// Each programme lists its sessions in order. Each session starts with its focus.
const fitnessWorkouts = {
  'upper-lower-mass': [
    ['Upper body A', 'Incline dumbbell press · 3 × 8–10', 'Lat pulldown · 3 × 8–10', 'Seated cable row · 3 × 10–12', 'Dumbbell lateral raise · 3 × 12–15', 'Cable triceps pressdown · 2 × 12–15'],
    ['Lower body A', 'Barbell back squat · 3 × 8–10', 'Dumbbell Romanian deadlift · 3 × 8–10', 'Leg extension · 3 × 10–12', 'Seated calf raise · 3 × 12–15', 'Dead bug · 2 × 8 per side'],
    ['Upper body B', 'Flat dumbbell bench press · 3 × 8–10', 'Chest-supported row · 3 × 8–10', 'Seated dumbbell shoulder press · 3 × 10', 'Neutral-grip pulldown · 3 × 10–12', 'Incline dumbbell curl · 2 × 10–12'],
    ['Lower body B', 'Barbell Romanian deadlift · 3 × 8–10', 'Leg press · 3 × 10–12', 'Reverse lunge · 2 × 10 per side', 'Seated leg curl · 3 × 10–12', 'Standing calf raise · 3 × 12–15']
  ],
  'push-pull-legs-bulk': [
    ['Push A', 'Incline dumbbell press · 3 × 8–10', 'Seated dumbbell shoulder press · 3 × 8–10', 'Cable fly · 2 × 12–15', 'Dumbbell lateral raise · 3 × 12–15', 'Rope triceps pressdown · 2 × 10–12'],
    ['Pull A', 'Chest-supported dumbbell row · 3 × 8–10', 'Neutral-grip lat pulldown · 3 × 10', 'Cable face pull · 3 × 12–15', 'Dumbbell hammer curl · 3 × 10–12'],
    ['Legs A', 'Barbell back squat · 3 × 8–10', 'Dumbbell Romanian deadlift · 3 × 8–10', 'Leg extension · 3 × 10–12', 'Standing calf raise · 3 × 12–15'],
    ['Push B', 'Flat dumbbell bench press · 3 × 8–10', 'Machine shoulder press · 3 × 10', 'Low-to-high cable fly · 2 × 12', 'Cable lateral raise · 3 × 12–15 per side', 'Overhead cable triceps extension · 2 × 12'],
    ['Pull B', 'Assisted pull-up · 3 × 6–10', 'Single-arm cable row · 3 × 10 per side', 'Reverse pec deck · 3 × 12–15', 'Incline dumbbell curl · 3 × 10–12'],
    ['Legs B', 'Leg press · 3 × 10–12', 'Barbell hip thrust · 3 × 8–10', 'Seated leg curl · 3 × 10–12', 'Seated calf raise · 3 × 12–15']
  ],
  'total-mass-blueprint': [
    ['Chest and triceps', 'Incline barbell press · 4 × 8–10', 'Flat dumbbell press · 3 × 8–10', 'Cable fly · 3 × 12–15', 'Overhead cable triceps extension · 3 × 10–12'],
    ['Back and biceps', 'Weighted or bodyweight pull-up · 4 × 5–8', 'Chest-supported row · 4 × 8–10', 'Single-arm cable pulldown · 3 × 10 per side', 'Dumbbell hammer curl · 3 × 10–12'],
    ['Quads and calves', 'Barbell back squat · 4 × 6–8', 'Leg press · 3 × 10–12', 'Rear-foot-elevated split squat · 3 × 8 per side', 'Standing calf raise · 4 × 10–15'],
    ['Shoulders and arms', 'Seated dumbbell shoulder press · 3 × 8–10', 'Cable lateral raise · 4 × 12–15 per side', 'Reverse pec deck · 3 × 12–15', 'EZ-bar curl · 3 × 8–12', 'Rope triceps pressdown · 3 × 10–12'],
    ['Glutes and hamstrings', 'Romanian deadlift · 4 × 6–8', 'Barbell hip thrust · 3 × 8–10', 'Seated leg curl · 3 × 10–12', '45-degree back extension · 2 × 12', 'Seated calf raise · 3 × 12–15']
  ],
  'lean-strength-cut': [
    ['Upper-body strength', 'Incline barbell bench press · 3 × 6–8', 'Seated cable row · 3 × 8–10', 'Dumbbell shoulder press · 2 × 8–10', 'Neutral-grip lat pulldown · 2 × 10', 'Easy incline treadmill walk · 10 min'],
    ['Lower-body strength', 'Barbell back squat · 3 × 5–8', 'Dumbbell Romanian deadlift · 3 × 8', 'Leg press · 2 × 10', 'Standing calf raise · 2 × 12'],
    ['Upper body and cardio', 'Flat dumbbell bench press · 3 × 8–10', 'Single-arm cable row · 3 × 10 per side', 'Cable face pull · 2 × 12–15', 'Incline treadmill walk at a conversational pace · 20 min'],
    ['Lower body and core', 'Trap-bar deadlift · 3 × 5', 'Reverse lunge · 3 × 8 per side', 'Seated leg curl · 2 × 12', 'Pallof press · 2 × 10 per side']
  ],
  'cut-and-condition': [
    ['Upper-body resistance', 'Incline dumbbell press · 3 × 10', 'Lat pulldown · 3 × 10', 'Seated cable row · 3 × 10', 'Dumbbell lateral raise · 2 × 12'],
    ['Lower-body resistance', 'Leg press · 3 × 10', 'Dumbbell Romanian deadlift · 3 × 10', 'Step-up · 2 × 8 per side', 'Seated leg curl · 2 × 12'],
    ['Bike intervals', 'Easy bike warm-up · 8 min', 'Stationary bike · 6 rounds of 30 sec brisk / 90 sec easy', 'Easy bike cooldown · 5 min', 'Gentle standing calf stretch · 2 × 20 sec per side'],
    ['Full-body circuit', 'Goblet squat · 3 × 10', 'Dumbbell bench press · 3 × 10', 'Chest-supported row · 3 × 10', 'Farmer carry · 3 × 25 m'],
    ['Steady cardio and mobility', 'Easy treadmill walk · 5 min', 'Incline walk at a conversational pace · 20–25 min', 'Half-kneeling hip-flexor stretch · 2 × 20 sec per side', 'Side-lying upper-back rotation · 2 × 6 per side']
  ],
  'shred-protocol': [
    ['Upper body', 'Barbell bench press · 4 × 4–6', 'Weighted or bodyweight pull-up · 4 × 5–8', 'Chest-supported row · 3 × 8–10', 'Seated dumbbell shoulder press · 3 × 8', 'Cable lateral raise · 2 × 12–15 per side'],
    ['Lower body', 'Barbell back squat · 4 × 4–6', 'Romanian deadlift · 3 × 6–8', 'Rear-foot-elevated split squat · 3 × 8 per side', 'Seated leg curl · 3 × 10–12', 'Standing calf raise · 3 × 12–15'],
    ['Conditioning', 'Easy stationary bike warm-up · 8–10 min', 'Stationary bike · 8 rounds of 40 sec hard / 80 sec easy', 'Easy stationary bike cooldown · 5 min', 'Gentle calf stretch · 2 × 25 sec per side'],
    ['Full body', 'Trap-bar deadlift · 3 × 4–6', 'Incline dumbbell press · 3 × 8–10', 'Front-foot-elevated reverse lunge · 3 × 8 per side', 'Seated cable row · 3 × 8–10', 'Farmer carry · 3 × 30 m'],
    ['Skills and core', 'Light paused front squat · 3 × 5 with a 2-sec pause', 'Light dumbbell push press · 3 × 5', 'Half-kneeling Pallof press · 3 × 10 per side', 'Single-arm suitcase carry · 3 × 25 m per side'],
    ['Active recovery', 'Easy cycle or walk · 15–20 min', 'Ankle rocks · 2 × 8 per side', 'Side-lying upper-back rotation · 2 × 6 per side', 'Half-kneeling hip-flexor stretch · 2 × 25 sec per side']
  ],
  'hypertrophy-foundation': [
    ['Upper body A', 'Incline dumbbell press · 3 × 8–10', 'Seated cable row · 3 × 10', 'Dumbbell lateral raise · 2 × 12', 'Rope triceps pressdown · 2 × 10–12'],
    ['Lower body A', 'Leg press · 3 × 10', 'Seated leg curl · 3 × 10–12', 'Low step-up with support · 2 × 8 per side', 'Supported standing calf raise · 2 × 12'],
    ['Upper body B', 'Machine chest press · 3 × 10', 'Neutral-grip lat pulldown · 3 × 10', 'Reverse pec deck · 2 × 12', 'Seated dumbbell curl · 2 × 10–12'],
    ['Lower body B', 'Goblet squat to a bench · 3 × 8–10', 'Glute bridge · 3 × 10', 'Leg extension · 2 × 10–12', 'Standing calf raise · 2 × 12']
  ],
  'classic-physique': [
    ['Chest', 'Incline dumbbell press · 3 × 8–10', 'Flat machine chest press · 3 × 10', 'Cable fly · 3 × 12', 'Push-up · 2 × 8–12'],
    ['Back', 'Neutral-grip lat pulldown · 3 × 8–10', 'Chest-supported row · 3 × 8–10', 'Single-arm cable row · 3 × 10 per side', 'Straight-arm pulldown · 2 × 12–15'],
    ['Legs', 'Barbell back squat · 3 × 8', 'Romanian deadlift · 3 × 8–10', 'Leg extension · 3 × 12', 'Seated leg curl · 3 × 12', 'Seated calf raise · 3 × 12–15'],
    ['Shoulders', 'Seated dumbbell shoulder press · 3 × 8–10', 'Cable lateral raise · 3 × 12 per side', 'Reverse pec deck · 3 × 12–15', 'Cable face pull · 2 × 15'],
    ['Arms', 'EZ-bar curl · 3 × 8–10', 'Rope triceps pressdown · 3 × 10–12', 'Incline dumbbell curl · 3 × 10', 'Overhead cable triceps extension · 3 × 12']
  ],
  'advanced-hypertrophy': [
    ['Push A · chest focus', 'Incline barbell bench press · 4 × 6–8', 'Flat dumbbell press · 3 × 8–10', 'Cable fly · 3 × 12–15', 'Rope triceps pressdown · 3 × 10–12'],
    ['Pull A · back thickness', 'Chest-supported row · 4 × 8–10', 'Weighted or bodyweight pull-up · 3 × 5–8', 'Reverse pec deck · 3 × 12–15', 'Incline dumbbell curl · 3 × 10–12'],
    ['Legs A · quad focus', 'Front squat · 4 × 6–8', 'Leg press · 3 × 10–12', 'Rear-foot-elevated split squat · 3 × 8 per side', 'Leg extension · 2 × 12–15', 'Standing calf raise · 3 × 12–15'],
    ['Push B · shoulder focus', 'Seated dumbbell shoulder press · 4 × 8–10', 'Low-incline dumbbell press · 3 × 10–12', 'Cable lateral raise · 4 × 12–15 per side', 'Overhead cable triceps extension · 3 × 10–12'],
    ['Pull B · lats and rear delts', 'Neutral-grip lat pulldown · 4 × 8–10', 'Single-arm high cable row · 3 × 10 per side', 'Reverse cable fly · 4 × 12–15', 'Dumbbell hammer curl · 3 × 10–12'],
    ['Legs B · glutes and hamstrings', 'Barbell Romanian deadlift · 4 × 6–8', 'Hip thrust · 3 × 8–10', 'Seated leg curl · 4 × 10–12', 'Reverse lunge · 2 × 10 per side', 'Seated calf raise · 3 × 12–15']
  ],
  'strength-wave': [
    ['Squat and accessories', 'Competition-style back squat · 4 × 4', 'Paused squat · 3 × 3 with a 2-sec pause', 'Dumbbell Romanian deadlift · 3 × 8', 'Side plank · 3 × 25 sec per side'],
    ['Bench press and upper back', 'Paused bench press · 4 × 4', 'Close-grip bench press · 3 × 6', 'Chest-supported row · 3 × 8', 'Rope triceps pressdown · 2 × 12'],
    ['Deadlift and posterior chain', 'Competition-style deadlift · 4 × 3', 'Light paused deadlift · 3 × 3', 'Seated leg curl · 3 × 10', 'Lat pulldown · 3 × 8–10'],
    ['Bench volume and squat technique', 'Bench press · 4 × 6 at a moderate load', 'Light tempo back squat · 3 × 5 with a 3-sec lower', 'Seated cable row · 3 × 10', 'Pallof press · 2 × 10 per side']
  ],
  'powerlifting-foundation': [
    ['Squat technique', 'Bodyweight squat to a bench · 2 × 8', 'Light barbell back squat or goblet squat · 3 × 5', 'Leg press · 2 × 10', 'Dead bug · 2 × 6 per side'],
    ['Bench technique', 'Light flat bench press · 3 × 5', 'Incline push-up · 2 × 8', 'Seated cable row · 3 × 10', 'Band pull-apart · 2 × 12'],
    ['Deadlift and bracing', 'Dowel hip hinge · 2 × 8', 'Light deadlift from blocks · 3 × 5', 'Glute bridge · 2 × 10', 'Bird dog · 2 × 6 per side']
  ],
  'peak-strength': [
    ['Squat specificity', 'Competition-style squat · 3 × 2 with 2–3 reps in reserve', 'Squat back-off sets · 2 × 3 at a lighter load', 'Light reverse lunge · 2 × 6 per side', 'Side plank · 2 × 25 sec per side'],
    ['Bench specificity', 'Competition-style paused bench press · 3 × 2 with 2–3 reps in reserve', 'Bench back-off sets · 2 × 3 at a lighter load', 'Chest-supported row · 3 × 8', 'Cable face pull · 2 × 12'],
    ['Deadlift specificity', 'Competition-style deadlift · 3 × 2 with 2–3 reps in reserve', 'Deadlift back-off sets · 2 × 3 at a lighter load', 'Light seated leg curl · 2 × 8', 'Dead bug · 2 × 8 per side'],
    ['Light technique rehearsal', 'Light squat with competition setup · 2 × 3', 'Light paused bench press · 3 × 3', 'Light deadlift with reset between reps · 2 × 2', 'Easy bike cooldown · 8 min']
  ],
  'wod-engine': [
    ['Row and hinge', 'Easy row warm-up · 6 min', 'Row · 4 × 500 m with 2 min easy recovery', 'Russian kettlebell swing · 3 × 12', 'Easy rowing cooldown · 5 min'],
    ['Squat, push and carry', 'Goblet squat · 3 × 10', 'Dumbbell push press · 3 × 8', 'Farmer carry · 4 × 25 m', 'Side plank · 2 × 25 sec per side'],
    ['Aerobic base', 'Easy bike warm-up · 5 min', 'Bike at a conversational pace · 25 min', 'Easy bike cooldown · 5 min', 'Side-lying upper-back rotation · 2 × 6 per side'],
    ['Mixed conditioning circuit', 'Low box step-up · 3 × 10 per side', 'Dumbbell hang clean · 3 × 6 per side', 'Row at a brisk, repeatable pace · 3 × 250 m', 'Incline push-up · 3 × 10', 'Easy walk cooldown · 5 min'],
    ['Grip and core', 'Ring row · 3 × 10', 'Suitcase carry · 3 × 25 m per side', 'Bird dog · 3 × 8 per side', 'Easy row at a conversational pace · 15 min']
  ],
  'functional-strength': [
    ['Squat and carry', 'Goblet squat · 3 × 10', 'Low step-up · 3 × 8 per side', 'Farmer carry · 3 × 30 m', 'Dead bug · 3 × 8 per side'],
    ['Push and pull', 'Single-arm dumbbell floor press · 3 × 10 per side', 'Ring row · 3 × 8–12', 'Half-kneeling single-arm dumbbell press · 3 × 8 per side', 'Pallof press · 2 × 10 per side'],
    ['Hinge and sled', 'Kettlebell deadlift · 3 × 8', 'Sled push · 4 × 20 m with walk-back recovery', 'Dumbbell reverse lunge · 3 × 8 per side', 'Suitcase carry · 3 × 20 m per side'],
    ['Mixed conditioning', 'Easy row warm-up · 6 min', 'Row · 5 rounds of 1 min brisk / 90 sec easy', 'Medicine-ball slam · 3 × 8', 'Easy walk cooldown · 5 min']
  ],
  'crossfit-comp-prep': [
    ['Squat strength and wall balls', 'Front squat · 4 × 3–5', 'Power clean technique at a manageable load · 4 × 3', 'Wall-ball throw · 4 × 10 with full recovery', 'Easy bike cooldown · 5 min'],
    ['Gymnastics and rowing', 'Ring support hold · 4 × 15–25 sec', 'Strict pull-up or band-assisted pull-up · 4 × 4–6', 'Hanging knee or toes-to-bar raise · 3 × 6–8', 'Row · 4 × 500 m with 2 min easy recovery'],
    ['Aerobic recovery', 'Bike at an easy conversational pace · 25–30 min', 'Ankle rocks · 2 × 10 per side', 'Half-kneeling hip-flexor stretch · 2 × 30 sec per side', 'Side-lying upper-back rotation · 2 × 8 per side'],
    ['Barbell cycling and short intervals', 'Push jerk technique at a manageable load · 5 × 3', 'Barbell hang power clean · 4 × 5 at a repeatable load', 'Assault bike · 6 rounds of 30 sec hard / 90 sec easy', 'Easy cycling cooldown · 5 min'],
    ['Competition-style circuit · 3 rounds', 'Easy row warm-up · 8 min', 'Row · 300 m per round', 'Wall-ball throw · 12 per round', 'Box step-over · 8 per round, then 2 min rest', 'Easy walk cooldown · 5 min'],
    ['Grip and coordination', 'Skipping practice or controlled double-unders · 5 × 30 sec', 'Dumbbell front-rack carry · 4 × 25 m', 'Single-leg Romanian deadlift · 3 × 8 per side', 'Hollow hold · 3 × 20 sec']
  ],
  'tempo-hypertrophy': [
    ['Upper-body tempo', 'Incline dumbbell press · 3 × 8, lower for 3 sec', 'Chest-supported row · 3 × 8, lower for 3 sec', 'Dumbbell lateral raise · 3 × 12, pause for 1 sec at the top', 'Rope triceps pressdown · 2 × 12, return for 3 sec'],
    ['Lower-body tempo', 'Goblet squat · 3 × 8, lower for 3 sec', 'Split squat · 3 × 8 per side, lower for 3 sec', 'Dumbbell Romanian deadlift · 3 × 8, lower for 3 sec', 'Standing calf raise · 3 × 12, pause for 2 sec at the top'],
    ['Upper-body pauses', 'Paused push-up · 3 × 8 with a 1-sec pause near the bottom', 'Lat pulldown · 3 × 10 with a 2-sec pause at the chest', 'Seated dumbbell shoulder press · 3 × 8, lower for 3 sec', 'Dumbbell curl · 2 × 10, lower for 3 sec'],
    ['Lower body and trunk control', 'Leg press · 3 × 10, lower for 3 sec', 'Hip thrust · 3 × 10 with a 2-sec pause at the top', 'Low step-down · 2 × 8 per side, lower for 3 sec', 'Dead bug · 3 × 6 per side with a 2-sec reach']
  ],
  'power-and-speed': [
    ['Acceleration', 'Easy jog and dynamic mobility · 8–10 min', 'Wall acceleration drill · 3 × 5 per side', 'Progressive run-through · 3 × 20 m', 'Short acceleration sprint · 5 × 20 m with 2–3 min rest', 'Easy walk cooldown · 5 min'],
    ['Upper-body power', 'Light medicine-ball chest throw · 4 × 5', 'Rotational medicine-ball throw · 3 × 5 per side', 'Dumbbell push press · 4 × 4', 'Chest-supported row · 3 × 8'],
    ['Lower-body power', 'Snap-down landing drill · 3 × 5', 'Low box jump with step-down · 4 × 3, resting between sets', 'Trap-bar deadlift with a fast lift and controlled lower · 4 × 3 at moderate load', 'Reverse lunge · 3 × 6 per side'],
    ['Agility and change of direction', 'Easy jog and dynamic mobility · 8–10 min', 'Lateral shuffle into controlled stop · 4 × 10 m per side', 'Planned 45-degree cut · 4 × 3 per side with walk-back recovery', 'Lateral bound and stick · 3 × 4 per side', 'Easy walk cooldown · 5 min']
  ],
  'plyometric-power': [
    ['Landing and vertical power', 'Easy jog and ankle mobility · 8 min', 'Snap-down landing drill · 3 × 5', 'Low box jump with step-down · 3 × 4', 'Standing calf raise · 2 × 12'],
    ['Lateral power and balance', 'Side shuffle warm-up · 4 × 10 m', 'Small lateral hop and stick · 3 × 4 per side', 'Lateral bound and stick · 3 × 4 per side', 'Single-leg balance · 2 × 25 sec per side'],
    ['Forward power', 'Easy jog and dynamic mobility · 8 min', 'Small two-foot pogo hop · 3 × 8', 'Standing broad jump and stick · 3 × 4', 'Easy walk cooldown · 5 min']
  ],
  'beginner-strength': [
    ['Full body A', 'Easy bike or treadmill warm-up · 5–8 min', 'Leg press · 3 × 10', 'Incline dumbbell press · 2 × 8–10', 'Seated cable row · 2 × 10', 'Dead bug · 2 × 6 per side'],
    ['Full body B', 'Easy bike or treadmill warm-up · 5–8 min', 'Goblet squat to a bench · 2 × 8', 'Lat pulldown · 2 × 10', 'Machine chest press · 2 × 10', 'Glute bridge · 2 × 10'],
    ['Full body C', 'Easy bike or treadmill warm-up · 5–8 min', 'Low step-up with support · 2 × 8 per side', 'Light dumbbell Romanian deadlift · 2 × 8', 'Seated cable row · 2 × 10', 'Incline push-up · 2 × 8', 'Bird dog · 2 × 6 per side']
  ],
  'home-foundation': [
    ['Full body A', 'March in place · 5 min', 'Squat to a stable chair · 2 × 8–10', 'Wall push-up · 2 × 8–10', 'Glute bridge · 2 × 10', 'Bird dog · 2 × 6 per side'],
    ['Lower body and core', 'March in place · 5 min', 'Bodyweight hip hinge · 2 × 10', 'Supported split squat · 2 × 6 per side', 'Supported standing calf raise · 2 × 12', 'Dead bug · 2 × 6 per side'],
    ['Upper body and balance', 'Easy marching and arm circles · 5 min', 'Incline push-up on a stable counter · 2 × 8', 'Prone W raise · 2 × 8', 'Wall slide · 2 × 8', 'Supported single-leg balance · 2 × 20 sec per side']
  ],
  'conditioning-base': [
    ['Steady walking', 'Easy walk warm-up · 5 min', 'Purposeful walk at a conversational pace · 15–20 min', 'Easy walk cooldown · 5 min', 'Supported calf stretch · 2 × 20 sec per side'],
    ['Walking intervals', 'Easy walk warm-up · 5 min', 'Walk · 6 rounds of 1 min brisk / 2 min easy', 'Easy walk cooldown · 5 min', 'Supported standing quadriceps stretch · 2 × 20 sec per side'],
    ['Low-impact endurance', 'Easy walk warm-up · 5 min', 'Comfortable continuous walk · 20–25 min', 'Easy walk cooldown · 5 min', 'Supported ankle rocks · 2 × 8 per side']
  ],
  'strength-power': [
    ['Lower-body strength', 'Barbell back squat · 3 × 6–8', 'Romanian deadlift · 3 × 8', 'Reverse lunge · 3 × 8 per side', 'Side plank · 2 × 25 sec per side'],
    ['Upper-body strength', 'Incline barbell press · 3 × 6–8', 'Chest-supported row · 3 × 8', 'Dumbbell overhead press · 3 × 8', 'Neutral-grip lat pulldown · 3 × 10'],
    ['Lower-body power', 'Snap-down landing drill · 3 × 5', 'Low box jump with step-down · 3 × 4', 'Trap-bar deadlift with a fast lift and controlled lower · 3 × 4 at moderate load', 'Step-up · 3 × 8 per side'],
    ['Upper-body power', 'Medicine-ball chest throw · 4 × 5', 'Light dumbbell push press · 3 × 5', 'Rotational medicine-ball throw · 3 × 5 per side', 'Seated cable row · 3 × 10']
  ],
  'athletic-performance': [
    ['Acceleration and coordination', 'Easy jog and dynamic mobility · 8 min', 'Marching knee-drive drill · 3 × 15 m', 'Progressive acceleration · 5 × 20 m with walk-back recovery', 'Easy walk cooldown · 5 min'],
    ['Lateral movement and agility', 'Lateral shuffle warm-up · 4 × 10 m', 'Lateral bound and stick · 3 × 4 per side', 'Cone-free 45-degree cuts · 4 × 3 per side', 'Single-leg balance reach · 2 × 6 per side'],
    ['Aerobic endurance', 'Easy walk or jog warm-up · 5 min', 'Walk or jog at a conversational pace · 25–30 min', 'Easy walk cooldown · 5 min', 'Supported calf stretch · 2 × 25 sec per side'],
    ['Single-leg strength and control', 'Bodyweight split squat · 3 × 10 per side', 'Single-leg glute bridge · 3 × 8 per side', 'Low step-down · 3 × 8 per side', 'Side plank · 3 × 25 sec per side']
  ],
  'stretching-beginner': [
    ['Hips and legs', 'Easy walk · 3 min', 'Supported calf stretch · 2 × 20 sec per side', 'Supported standing quadriceps stretch · 2 × 20 sec per side', 'Seated hamstring stretch with a soft knee · 2 × 20 sec per side'],
    ['Shoulders and upper back', 'Easy walk and arm circles · 3 min', 'Cross-body shoulder stretch · 2 × 20 sec per side', 'Gentle doorway chest stretch · 2 × 20 sec', 'Seated upper-back rotation · 2 × 5 per side'],
    ['Full-body reset', 'Easy walk · 3 min', 'Supported split-stance hip-flexor stretch · 2 × 20 sec per side', 'Seated hamstring stretch · 2 × 20 sec per side', 'Cross-body shoulder stretch · 2 × 20 sec per side']
  ],
  'stretching-intermediate': [
    ['Hips and posterior chain', 'Easy walk and gentle joint movements · 4 min', 'Half-kneeling hip-flexor stretch · 2 × 30 sec per side', 'Lying figure-four glute stretch · 2 × 30 sec per side', 'Seated hamstring stretch · 2 × 30 sec per side'],
    ['Upper back and chest', 'Easy march and shoulder circles · 4 min', 'Side-lying upper-back rotation · 2 × 8 per side', 'Doorway chest stretch · 2 × 30 sec per side', 'Kneeling lat stretch with hands on the floor · 2 × 30 sec'],
    ['Full-body flexibility', 'Easy walk and joint movements · 4 min', 'Standing calf stretch · 2 × 30 sec per side', 'Half-kneeling hip-flexor stretch · 2 × 30 sec per side', 'Side-lying upper-back rotation · 2 × 6 per side', 'Cross-body shoulder stretch · 2 × 30 sec per side']
  ],
  'stretching-advanced': [
    ['Hip rotation and adductors', 'Gradual walk and hip mobility warm-up · 5 min', 'Controlled 90/90 hip transitions · 3 × 6 per side', 'Seated wide-leg hip hinge · 3 × 30 sec', 'Adductor rock-back · 3 × 8 per side'],
    ['Shoulders and upper back', 'Easy walk and shoulder mobility · 5 min', 'Wall slide with slow return · 3 × 8', 'Side-lying upper-back rotation · 3 × 8 per side', 'Doorway chest stretch · 3 × 30 sec per side', 'Kneeling lat stretch · 2 × 40 sec'],
    ['Hip flexors, hamstrings and calves', 'Gradual walk and leg mobility warm-up · 5 min', 'Half-kneeling hip-flexor stretch with overhead reach · 3 × 35 sec per side', 'Supported single-leg hamstring stretch · 3 × 35 sec per side', 'Bent-knee calf stretch · 3 × 30 sec per side'],
    ['Full-body transitions', 'Easy walk and mobility warm-up · 5 min', 'Controlled 90/90 hip transitions · 2 × 8 per side', 'Supported lateral squat shift · 3 × 6 per side', 'Side-lying upper-back rotation · 3 × 6 per side', 'Relaxed breathing lying on your back · 2 min']
  ],
  'form-control': [
    ['Squat and push technique', 'Easy walk and ankle rocks · 5 min', 'Bodyweight squat to a bench · 3 × 8', 'Light incline dumbbell press · 2 × 10', 'Seated cable row · 2 × 10'],
    ['Hinge and pull technique', 'Easy bike warm-up · 5 min', 'Dowel hip hinge · 2 × 8', 'Light lat pulldown · 2 × 10', 'Glute bridge · 2 × 10', 'Bird dog · 2 × 6 per side'],
    ['Full-body practice', 'Easy treadmill warm-up · 5 min', 'Low step-up with support · 2 × 8 per side', 'Machine chest press · 2 × 10', 'Light seated cable row · 2 × 10', 'Dead bug · 2 × 6 per side']
  ],
  'foundation': [
    ['Full-body strength A', 'Easy bike warm-up · 5 min', 'Leg press · 3 × 10', 'Incline dumbbell press · 3 × 10', 'Seated cable row · 3 × 10'],
    ['Full-body strength B', 'Easy walk and hip hinges · 5 min', 'Goblet squat · 3 × 8', 'Light dumbbell Romanian deadlift · 2 × 10', 'Lat pulldown · 3 × 10', 'Incline push-up · 2 × 8–10'],
    ['Full body and light cardio', 'Easy treadmill warm-up · 5 min', 'Low step-up · 2 × 8 per side', 'Machine chest press · 3 × 10', 'Chest-supported dumbbell row · 2 × 10', 'Stationary bike at a conversational pace · 10 min']
  ],
  'muscle-building': [
    ['Upper body A', 'Incline barbell bench press · 3 × 8–10', 'Lat pulldown · 3 × 8–10', 'Seated cable row · 3 × 10', 'Dumbbell lateral raise · 2 × 12'],
    ['Lower body A', 'Barbell back squat · 3 × 8', 'Dumbbell Romanian deadlift · 3 × 8–10', 'Leg extension · 3 × 10–12', 'Standing calf raise · 2 × 12'],
    ['Upper body B', 'Flat dumbbell press · 3 × 8–10', 'Chest-supported row · 3 × 8–10', 'Dumbbell shoulder press · 3 × 10', 'Rope triceps pressdown · 2 × 12'],
    ['Lower body B', 'Leg press · 3 × 10', 'Dumbbell reverse lunge · 3 × 8 per side', 'Seated leg curl · 3 × 10–12', 'Seated calf raise · 2 × 12']
  ],
  'lactic-capacity': [
    ['Lower-body resistance circuit', 'Easy bike warm-up · 8 min', 'Goblet squat · 3 × 12', 'Dumbbell Romanian deadlift · 3 × 10', 'Dumbbell reverse lunge · 3 × 8 per side', 'Easy walk cooldown · 5 min'],
    ['Upper-body resistance circuit', 'Easy row warm-up · 8 min', 'Dumbbell bench press · 3 × 12', 'Chest-supported row · 3 × 12', 'Dumbbell push press · 3 × 8', 'Farmer carry · 3 × 30 m'],
    ['Bike intervals', 'Easy bike warm-up · 10 min', 'Stationary bike · 8 rounds of 45 sec hard / 90 sec easy', 'Easy cycle cooldown · 5–8 min', 'Supported hip-flexor stretch · 2 × 25 sec per side'],
    ['Full-body capacity · 3 rounds', 'Easy row warm-up · 8 min', 'Row · 300 m per round', 'Kettlebell deadlift · 10 per round', 'Low step-up · 8 per side each round, then 2 min rest', 'Easy walk cooldown · 5 min']
  ]
};
