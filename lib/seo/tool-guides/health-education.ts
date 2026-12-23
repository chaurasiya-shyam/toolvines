import type { ToolGuideMap } from './types';

export const healthEducationGuides: ToolGuideMap = {
  "age-calculator": { how: "Your age is counted in whole years first, then the months and days left over since your last birthday. Because months have different lengths, two people born 30 days apart can show different month counts.", faq: [
    ["How is age counted for someone born on 29 February?", "In years without a 29 February, the birthday is usually counted as 28 February or 1 March, depending on the country. For official forms, follow the rule used by the office you are applying to."],
    ["How do I work out my age on a past or future date?", "Count from your date of birth to that date instead of to today. This is what exam and job forms mean by \"age as on\" a cut-off date."]] },
  "bmi-calculator": { how: "BMI is your weight in kilograms divided by your height in metres squared. Someone who is 70 kg and 1.75 m tall has a BMI of 70 / (1.75 × 1.75) = 22.9.", faq: [
    ["What is a healthy BMI for an adult?", "The World Health Organization calls 18.5 to 24.9 the normal range, 25 to 29.9 overweight, and 30 or more obese. For people of South Asian origin, doctors often use lower limits, with extra health risk starting at about 23."],
    ["When is BMI misleading?", "It cannot tell muscle from fat, so athletes can score high while being lean. It is also not meant for pregnancy, and children need age-based growth charts."]] },
  "calorie-calculator": { how: "The calculator first estimates the calories your body uses at rest, then multiplies by an activity factor from about 1.2 for a desk job to 1.9 for very hard training. That total is your maintenance level. Eating below it leads to weight loss, eating above it to weight gain.", faq: [
    ["How many calories should I cut to lose weight?", "A cut of about 500 calories a day is a common starting point and gives roughly half a kilogram a week. Very low intakes should only be followed with a doctor's advice."],
    ["Why did my weight not change as predicted?", "The formula gives an average for people of your size, and real needs vary by 10 percent or more. Track your weight for two or three weeks, then adjust by 100 to 200 calories."]] },
  "bmr-calculator": { how: "BMR is the energy your body needs in a day just to stay alive at rest. The Mifflin-St Jeor formula is 10 × weight in kg + 6.25 × height in cm − 5 × age, plus 5 for men or minus 161 for women.", faq: [
    ["What is the difference between BMR and TDEE?", "BMR covers rest only. TDEE adds movement, exercise and digestion, so it is the number to compare with what you eat."],
    ["Which formula should I trust?", "Mifflin-St Jeor is usually closest for most adults. Harris-Benedict is older and tends to read slightly higher."]] },
  "body-fat-calculator": { how: "The US Navy method uses a tape measure. Men need height, neck and waist. Women also need hips. It estimates the share of your weight that is fat from the ratio between those measurements.", faq: [
    ["How do I measure correctly?", "Measure on bare skin with the tape level and snug, not tight. Take the neck just below the larynx and the waist at the navel for men or the narrowest point for women. Measure twice and use the average."],
    ["How accurate is it?", "Expect it to be within about 3 to 4 percentage points of a lab scan. It is most useful for following your own change over time."]] },
  "ideal-weight-calculator": { how: "These formulas start from a base weight at 5 feet tall and add a fixed amount for every inch above it. Devine, for example, uses 50 kg for men or 45.5 kg for women, plus 2.3 kg per inch.", faq: [
    ["Why do the formulas give different answers?", "Each was built from a different group of people, and some were made for medicine doses rather than fitness. Treat the results as a range, not a target."],
    ["Do these formulas work for short people?", "They were designed for heights above 5 feet. Below that, a healthy BMI range is a better guide."]] },
  "pregnancy-due-date-calculator": { how: "The standard method, called Naegele's rule, adds 280 days (40 weeks) to the first day of your last period. If your cycle is longer or shorter than 28 days, the date moves by the same number of days.", faq: [
    ["How likely is birth on the due date itself?", "Only about 1 in 20 babies arrive on that exact day. Most are born in the two weeks before or after it."],
    ["My scan gave a different date. Which is right?", "An early ultrasound scan is more exact than counting from a period, so follow the date given by your doctor or midwife."]] },
  "pregnancy-week-calculator": { how: "Weeks are counted from the first day of your last period, so week 1 begins about two weeks before conception. The first trimester runs to week 13, the second to week 27, and the third from week 28 to birth.", faq: [
    ["How many months pregnant am I at 20 weeks?", "Twenty weeks is about four and a half months, or halfway. Doctors use weeks because calendar months have different lengths."],
    ["When is a pregnancy called full term?", "From 39 weeks to 40 weeks and 6 days. Babies born before 37 weeks are called preterm."]] },
  "ovulation-calculator": { how: "Ovulation usually happens about 14 days before the next period, not 14 days after the last one. In a 32-day cycle that is around day 18. The fertile window is the five days before ovulation and the day itself.", faq: [
    ["Can I use this as birth control?", "No. Cycles shift with stress, illness and travel, so a calendar estimate is not a safe way to avoid pregnancy."],
    ["What if my cycle is irregular?", "Use the average of your last few cycles and treat the result as a rough guide. Ovulation test strips give a better answer when cycles vary by more than a few days."]] },
  "water-intake-calculator": { how: "The estimate starts from body weight, at roughly 30 to 35 ml per kilogram, and adds more for exercise. A 65 kg person needs about 2 to 2.3 litres on a quiet day.", faq: [
    ["Do tea, coffee and food count?", "Yes. Around a fifth of our water comes from food, and tea and coffee count too."],
    ["How can I tell if I am drinking enough?", "Pale yellow urine and rarely feeling thirsty are good signs. People with kidney or heart conditions should follow their doctor's limit instead."]] },
  "protein-intake-calculator": { how: "Your target is your body weight multiplied by a number of grams per kilogram that depends on your goal. The basic need for a healthy adult is 0.8 g per kg. People who lift weights usually aim for 1.6 to 2.2 g per kg.", faq: [
    ["How do I spread protein over the day?", "Split it across three or four meals of about 20 to 40 grams each. Two eggs give about 12 g, 100 g of cooked chicken about 30 g, and a cup of cooked dal about 15 to 18 g."],
    ["Is too much protein harmful?", "Up to about 2 g per kg is considered safe for healthy adults. Anyone with kidney disease should ask a doctor first."]] },
  "life-timeline-simulator": { how: "The page takes your date of birth and daily habits and turns them into years. Eight hours of sleep a night is one third of a lifetime, and three hours of screen time a day adds up to about nine years over a 75-year life.", faq: [
    ["Is this a prediction of how long I will live?", "No. It uses an average life length only to show how time adds up. It knows nothing about your health."],
    ["What is it useful for?", "It makes small habits visible. Changing one hour a day is about 15 full days a year."]] },
  "gpa-calculator": { how: "Multiply each course's grade points by its credit hours, add the results, then divide by the total credits. An A (4.0) in a 3-credit course and a B (3.0) in a 4-credit course give (12 + 12) / 7 = 3.43.", faq: [
    ["Do courses with more credits matter more?", "Yes. A 4-credit course moves your GPA twice as much as a 2-credit course with the same grade."],
    ["Do pass/fail courses count?", "Usually they add credits but no grade points, so leave them out. Check your college's rules."]] },
  "cgpa-calculator": { how: "CGPA combines every semester. If all semesters carry equal credits, it is the plain average of the semester GPAs. If not, each semester counts according to its credits.", faq: [
    ["How do I convert CGPA to a percentage?", "Many Indian boards and universities used CGPA × 9.5, so 8.2 becomes 77.9 percent. Some universities have their own formula, printed on the mark sheet, and that one always wins."],
    ["Can one bad semester be recovered?", "Yes, but the more semesters you have finished, the less each new one moves the average."]] },
  "percentage-calculator": { how: "Three questions cover most cases. X% of Y is X × Y / 100. X as a percentage of Y is X / Y × 100. The change from X to Y is (Y − X) / X × 100.", faq: [
    ["Why is a 20% rise followed by a 20% fall not zero?", "Because the fall is taken from the larger number. 100 rises to 120, then 20% of 120 is 24, which leaves 96."],
    ["What is the difference between percent and percentage points?", "If a rate moves from 5% to 7%, it rose by 2 percentage points, which is a 40 percent increase."]] },
  "marks-percentage-calculator": { how: "Add the marks you scored, divide by the total marks possible, and multiply by 100. Scoring 412 out of 500 is 82.4 percent.", faq: [
    ["What if my subjects have different maximum marks?", "Add all the maximums together first. Do not average the percentage of each subject, because that gives a 50-mark paper the same weight as a 100-mark one."],
    ["What does best of five mean?", "Some boards and colleges count only your five highest subjects. Enter just those five to get that figure."]] },
  "grade-calculator": { how: "The score you need in the final is (target − current grade × share already completed) / share of the final. With 78% so far, a final worth 40% and a target of 80%, you need (80 − 78 × 0.6) / 0.4 = 83 percent.", faq: [
    ["What if the answer is above 100?", "The target cannot be reached with the final alone. Ask about extra credit or choose a lower target."],
    ["Where do I find the weight of the final?", "It is normally in the course outline, for example 60% coursework and 40% final exam."]] },
  "attendance-calculator": { how: "Attendance is classes attended divided by classes held. If you are below the required level, the tool finds how many classes in a row you must attend. If you are above it, it finds how many you can miss.", faq: [
    ["I have attended 30 of 45 classes. How many more do I need for 75%?", "You are at 66.7%. You must attend the next 15 classes without a break, which gives 45 out of 60, or exactly 75%."],
    ["Does medical leave count?", "Many colleges relax the rule when you hand in a medical certificate, but it is rarely automatic. Ask your department."]] },
  "study-hours-calculator": { how: "A common rule is two to three hours of study a week for every credit hour of class. A 15-credit load means about 30 hours of study on top of lectures. The tool spreads your total across the days you have free.", faq: [
    ["How long should one study session be?", "Blocks of 25 to 50 minutes with a short break work well for most people. Several short sessions over the week beat one long one."],
    ["What if the plan does not fit my week?", "Give the most time to the subjects with the highest marks at stake or the weakest scores, and cut the rest."]] },
  "exam-score-predictor": { how: "The estimate combines your mock test scores with the hours you still plan to study. It assumes more study gives smaller gains as your score rises, which is what most learners see.", faq: [
    ["How far can I trust the predicted score?", "Treat it as a rough guide. It does not know the difficulty of your paper, your sleep or your nerves on the day."],
    ["How do I make it more useful?", "Use scores from full, timed mock papers, not chapter tests, and update them every week."]] },
  "rank-predictor": { how: "The tool turns your score or percentile into a likely rank using the number of candidates. With 10 lakh candidates, a 99 percentile means about 1 percent did as well or better, which is a rank near 10,000.", faq: [
    ["Is this based on official results?", "No. It uses a general curve, not the data of a given year. Paper difficulty and cut-offs change every year, so check the official result before making admission choices."],
    ["What is the difference between percentage and percentile?", "Percentage is the share of marks you scored. Percentile is the share of candidates you beat."]] },
};
