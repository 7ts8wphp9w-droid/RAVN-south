package com.ravnsouth.repbook;

import android.Manifest;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

/** Local activity alerts only. Never registers background push tokens. */
@CapacitorPlugin(name = "RavnNotifications", permissions = {
    @Permission(alias = "notifications", strings = {Manifest.permission.POST_NOTIFICATIONS})
})
public class RavnNotificationsPlugin extends Plugin {
    private static final String CHANNEL = "repbook_activity";
    private static final int ALERT_ID = 1004;

    private NotificationManager manager() {
        return getContext().getSystemService(NotificationManager.class);
    }

    private String permission() {
        NotificationManager nm = manager();
        if (nm == null) return "denied";
        if (Build.VERSION.SDK_INT >= 33) {
            PermissionState state = getPermissionState("notifications");
            if (state != PermissionState.GRANTED) {
                return state == PermissionState.DENIED ? "denied" : "prompt";
            }
        }
        if (!nm.areNotificationsEnabled()) return "denied";
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationChannel channel = nm.getNotificationChannel(CHANNEL);
            if (channel != null && channel.getImportance() == NotificationManager.IMPORTANCE_NONE)
                return "denied";
        }
        return "granted";
    }

    private void resolveStatus(PluginCall call) {
        JSObject result = new JSObject();
        result.put("permission", permission());
        call.resolve(result);
    }

    @PluginMethod public void status(PluginCall call) {
        resolveStatus(call);
    }

    @PluginMethod public void requestPermission(PluginCall call) {
        if (Build.VERSION.SDK_INT < 33 ||
            getPermissionState("notifications") == PermissionState.GRANTED) {
            resolveStatus(call);
            return;
        }
        requestPermissionForAlias("notifications", call, "notificationPermissionCallback");
    }

    @PermissionCallback private void notificationPermissionCallback(PluginCall call) {
        resolveStatus(call);
    }

    @PluginMethod public void openSettings(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            try {
                Intent intent;
                if (Build.VERSION.SDK_INT >= 26) {
                    intent = new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS)
                        .putExtra(Settings.EXTRA_APP_PACKAGE, getContext().getPackageName());
                } else {
                    intent = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
                        Uri.parse("package:" + getContext().getPackageName()));
                }
                getActivity().startActivity(intent);
                call.resolve();
            } catch (Exception ex) { call.reject("Unable to open notification settings."); }
        });
    }

    @PluginMethod public void alert(PluginCall call) {
        if (!"granted".equals(permission())) { call.resolve(); return; }
        try {
            NotificationManager nm = manager();
            if (Build.VERSION.SDK_INT >= 26) {
                NotificationChannel channel = new NotificationChannel(CHANNEL,
                    "Repbook activity", NotificationManager.IMPORTANCE_DEFAULT);
                channel.setDescription("Device alerts for new Repbook activity");
                nm.createNotificationChannel(channel);
            }
            Intent intent = new Intent(getContext(), MainActivity.class)
                .addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
            PendingIntent tap = PendingIntent.getActivity(getContext(), ALERT_ID, intent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            Notification.Builder builder = Build.VERSION.SDK_INT >= 26
                ? new Notification.Builder(getContext(), CHANNEL) : new Notification.Builder(getContext());
            nm.notify(ALERT_ID, builder
                .setSmallIcon(android.R.drawable.ic_dialog_info)
                .setContentTitle("Repbook")
                .setContentText("You have new activity. Open Repbook to see it.")
                .setContentIntent(tap).setAutoCancel(true)
                .setVisibility(Notification.VISIBILITY_PRIVATE).build());
            call.resolve();
        } catch (SecurityException ex) { call.resolve(); }
        catch (Exception ex) { call.reject("Unable to show device alert."); }
    }
}
