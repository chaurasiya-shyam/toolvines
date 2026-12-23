import type { ToolGuideMap } from './types';

export const moneyBusinessGuides: ToolGuideMap = {
  "emi-calculator": { how: "EMI = P × r × (1 + r)^n / ((1 + r)^n − 1), where P is the loan, r the monthly interest rate and n the number of months. A loan of ₹10 lakh at 9% for 10 years costs about ₹12,668 a month.", faq: [
    ["Why is so much of my early EMI interest?", "Interest is charged on the balance still owed, and that is highest at the start. As the balance falls, more of the same EMI goes to the loan itself."],
    ["Is it better to shorten the term or lower the EMI after a part payment?", "Keeping the EMI the same and shortening the term saves more interest. Lowering the EMI helps your monthly budget."]] },
  "home-loan-emi-calculator": { how: "The EMI depends on the amount borrowed, the yearly rate and the number of years. On a 20-year loan at 8.5%, you pay about ₹868 a month for each lakh, and the total interest is slightly more than the loan itself.", faq: [
    ["How much of the price will a bank lend?", "In India, banks can lend up to 90% for loans up to ₹30 lakh, 80% up to ₹75 lakh and 75% above that. You pay the rest, plus stamp duty and registration."],
    ["What happens to my EMI when the repo rate changes?", "Most floating-rate home loans follow the repo rate. Banks usually change the number of months first and keep the EMI the same unless you ask."]] },
  "mortgage-calculator": { how: "A full monthly payment has four parts: principal, interest, property tax and insurance. Lenders call this PITI. If your deposit is small, mortgage insurance may be added as well.", faq: [
    ["Is a 15-year or a 30-year mortgage better?", "A 15-year loan has a higher monthly payment but far less total interest, often less than half. A 30-year loan leaves more room in your monthly budget."],
    ["Why is my real payment higher than the loan payment?", "Lenders often collect property tax and insurance each month with the loan. Both can rise over time even when your interest rate is fixed."]] },
  "car-loan-calculator": { how: "The loan is the on-road price minus your down payment. Interest is charged on the falling balance, so the EMI stays the same while the interest part shrinks each month.", faq: [
    ["How long should a car loan be?", "Three to five years is sensible. Cars lose value quickly, and with a seven-year loan you can owe more than the car is worth."],
    ["What is the catch with a zero percent offer?", "You usually give up a cash discount, or pay a processing fee. Compare the total amount paid under both options."]] },
  "bike-loan-calculator": { how: "Two-wheeler loans work like car loans but are smaller, shorter and usually cost more, often 10% to 18% a year. The tool shows the EMI and the total interest over the term.", faq: [
    ["What is the difference between a flat rate and a reducing rate?", "A flat rate charges interest on the full loan for the whole term. A flat 8% can cost about the same as a reducing 14%, so always ask which one is quoted."],
    ["Should I pay a bigger down payment?", "Yes if you can. It cuts the interest and may get you a lower rate."]] },
  "loan-eligibility-calculator": { how: "Lenders limit your total EMIs to a share of your monthly income, usually 40% to 50%. The tool takes away your present EMIs, then finds the loan that the remaining amount can repay.", faq: [
    ["How can I raise the amount I can borrow?", "Close small loans, choose a longer term, or add a co-applicant with income. A credit score above 750 also helps."],
    ["Will the bank lend me exactly this much?", "Not always. Banks also look at your age, job, credit history and the value of the property."]] },
  "sip-calculator": { how: "Each monthly amount grows from the day it is invested. The total is P × ((1 + i)^n − 1) / i × (1 + i), where i is the monthly return. ₹5,000 a month for 15 years at 12% grows to about ₹25 lakh, of which ₹9 lakh is your own money.", faq: [
    ["Is a 12% return guaranteed?", "No. Equity funds go up and down, and some years are negative. Try 8%, 10% and 12% to see a range."],
    ["Is it better to start early or invest more?", "Starting early usually wins. The last few years of a long SIP add the most, because growth builds on earlier growth."]] },
  "swp-calculator": { how: "Each month the balance earns a return, then your withdrawal is taken out. If you take out less than the growth, the balance rises. If you take out more, it slowly runs down.", faq: [
    ["How much can I withdraw safely?", "Many planners start at about 4% of the invested amount a year for a 30-year retirement, rising with inflation. Lower is safer."],
    ["How is an SWP taxed in India?", "Only the gain inside each withdrawal is taxed, not the whole amount. That is why it can be more tax-friendly than deposit interest."]] },
  "fd-calculator": { how: "Most Indian banks add interest every quarter. Maturity value = P × (1 + r/4)^(4t). ₹1 lakh at 7% for 5 years grows to about ₹1,41,478.", faq: [
    ["Why does the bank deduct tax from my FD?", "Banks deduct TDS when your interest in a year passes the limit set by law. You can submit Form 15G or 15H if your income is below the taxable level."],
    ["What if I break the FD early?", "You normally get the rate for the time completed, less a penalty of about 0.5% to 1%."]] },
  "rd-calculator": { how: "You deposit the same amount every month, and interest is added each quarter. The first deposit earns for the full term and the last one for a single month, so the return looks lower than an FD at the same rate.", faq: [
    ["What happens if I miss a month?", "Banks charge a small penalty, and too many missed payments can close the account."],
    ["RD or SIP: which is better?", "An RD gives a fixed, known return. A SIP in a mutual fund can earn more but can also lose money. Use an RD for goals within about three years."]] },
  "cagr-calculator": { how: "CAGR = (final value / starting value)^(1 / years) − 1. Money that grows from ₹1 lakh to ₹2 lakh in 6 years has a CAGR of 12.2%.", faq: [
    ["How is CAGR different from average return?", "A fund that gains 50% and then loses 50% has an average return of 0%, but you end with 75% of your money. CAGR shows that loss, and a simple average hides it."],
    ["Can I use it for monthly investments?", "No. CAGR fits one payment in and one value out. For many payments on different dates, use XIRR."]] },
  "inflation-calculator": { how: "Future cost = today's cost × (1 + inflation)^years. At 6% a year, prices double in about 12 years, so something that costs ₹50,000 today would cost about ₹1 lakh.", faq: [
    ["Which inflation rate should I enter?", "India's long-run average is around 5% to 6%. School fees and medical costs often rise faster, so use 8% to 10% for those."],
    ["How does inflation affect my savings?", "If a deposit pays 6% and prices rise 6%, your money buys exactly the same as before. Your real return is zero."]] },
  "compound-interest-calculator": { how: "Interest is added to the balance, and the next round of interest is worked out on the bigger balance. The formula is A = P × (1 + r/n)^(nt), where n is how many times a year interest is added.", faq: [
    ["What is the rule of 72?", "Divide 72 by the yearly rate to get the years needed to double your money. At 8%, that is about 9 years."],
    ["Does monthly compounding make a big difference?", "A small one. ₹1 lakh at 8% for 10 years gives ₹2,15,892 with yearly compounding and ₹2,21,964 with monthly."]] },
  "gst-calculator": { how: "To add GST, multiply the price by the rate. To take GST out of a price that already includes it, divide by 1 + rate. ₹1,180 including 18% GST is ₹1,000 plus ₹180 tax.", faq: [
    ["What are the GST rates in India now?", "Since 22 September 2025 the main rates are 5% and 18%, with 40% for luxury and harmful goods. The old 12% and 28% slabs are kept here for older bills."],
    ["When do I charge CGST and SGST instead of IGST?", "For a sale inside one state, the tax is split equally between CGST and SGST. For a sale to another state, the full amount is IGST."]] },
  "salary-calculator": { how: "Pay is converted through hours. A yearly salary divided by 52 weeks and by your weekly hours gives the hourly rate. ₹6,00,000 a year at 40 hours a week is about ₹288 an hour.", faq: [
    ["Is this pay before or after tax?", "Before tax. Use the in-hand salary calculator to see what reaches your bank account."],
    ["How many working days are in a month?", "About 21.7 on average for a five-day week, and 26 for a six-day week. Many Indian employers use 26 to work out a day's wage."]] },
  "tax-calculator": { how: "Income tax is worked out slab by slab. Only the part of your income inside a slab is taxed at that slab's rate, so moving into a higher slab never lowers your take-home pay on the earlier part.", faq: [
    ["What is taxable income?", "Your total income minus the deductions you are allowed to claim, such as the standard deduction for salaried people."],
    ["Is this figure my final tax?", "It is an estimate. Special income such as capital gains is taxed at its own rates. Check with a tax adviser before you file."]] },
  "advanced-tax-calculator": { how: "The tool works out your tax twice, once under the old regime with your deductions and once under the new regime with lower rates and few deductions, then shows which is cheaper.", faq: [
    ["Which regime is usually better?", "For FY 2025-26 the new regime has no tax up to ₹12 lakh of normal income, or ₹12.75 lakh for salaried people. The old regime can still win at higher incomes if you claim large HRA, 80C and home loan deductions."],
    ["What is marginal relief?", "It stops a small rise in income from causing a much larger rise in tax when you just cross a limit, such as the ₹12 lakh mark or a surcharge level."]] },
  "advanced-salary-calculator": { how: "CTC includes money you never see in your account, such as the employer's PF share and gratuity. The tool takes those out, then removes your own PF, professional tax and income tax to reach the monthly in-hand amount.", faq: [
    ["Why is my in-hand salary so much lower than CTC / 12?", "The employer's PF, gratuity, insurance and yearly bonus are all counted in CTC. After tax and your own PF, in-hand pay is often 70% to 80% of CTC."],
    ["How do I compare two offers?", "Compare the fixed monthly in-hand pay first. Then look at how certain the variable pay is and whether joining bonuses must be paid back."]] },
  "payroll-benefits-calculator": { how: "For each employee, the tool adds the employer's costs to the gross salary and takes the employee's share out of it. PF is 12% of basic pay from each side, and ESI applies to wages up to ₹21,000 a month at 0.75% and 3.25%.", faq: [
    ["How is gratuity worked out?", "Last basic pay plus DA × 15 / 26 × years of service. Employers often set aside 4.81% of basic pay each month for it."],
    ["Is professional tax the same everywhere?", "No. Each state sets its own, up to ₹2,500 a year, and some states do not charge it at all."]] },
  "retirement-switch-calculator": { how: "This page has two parts. The retirement part projects NPS and PPF savings and the pension they could pay. The job switch part adds up bonuses, notice buyout and stock so that two offers can be compared fairly.", faq: [
    ["How much of my NPS must buy a pension?", "The rules have changed recently and differ for government and private subscribers. Check the current PFRDA rule and enter that share here."],
    ["How should I value stock options in an offer?", "Shares of a private company cannot be sold easily, so many people count only a part of their value. Look at the vesting schedule and the price you must pay."]] },
  "freelancer-business-tax-calculator": { how: "Under presumptive tax, you pay on a fixed share of your receipts and need not keep detailed books. Section 44ADA treats 50% of a professional's receipts as profit. Section 44AD uses 8% for a business, or 6% on digital payments.", faq: [
    ["Who can use section 44ADA?", "Listed professions such as doctors, lawyers, engineers, architects, accountants and technical consultants, with receipts up to ₹50 lakh a year, or ₹75 lakh if cash is 5% or less."],
    ["Do I need GST registration as a freelancer?", "Usually once your services pass ₹20 lakh a year, or ₹10 lakh in some special states."]] },
  "advanced-wealth-calculator": { how: "XIRR finds the single yearly return that explains a set of payments made on different dates. It tries a rate, checks the result and improves it until money in and money out balance.", faq: [
    ["Why does XIRR show an error or a strange number?", "It needs at least one payment in and one value out, with opposite signs. Very short periods also give extreme yearly figures."],
    ["When should I use XIRR instead of CAGR?", "Use XIRR for a SIP or any set of deposits on different dates. Use CAGR when you invested once."]] },
  "margin-calculator": { how: "Margin compares profit with the selling price. Markup compares the same profit with the cost. Buying at ₹80 and selling at ₹100 is a 20% margin but a 25% markup.", faq: [
    ["How do I set a price for a target margin?", "Divide the cost by 1 minus the margin. For a 40% margin on a ₹60 cost, the price is 60 / 0.6 = ₹100."],
    ["Can margin be more than 100%?", "No, because profit cannot be larger than the selling price. Markup can be any size."]] },
  "profit-calculator": { how: "Profit is the selling price minus the cost price and all other costs, such as shipping, packing and fees. Margin divides that profit by sales, and return divides it by what you spent.", faq: [
    ["What is the difference between gross and net profit?", "Gross profit takes away only the cost of the goods. Net profit also takes away rent, wages, advertising, fees and tax."],
    ["Which costs do sellers often forget?", "Returns, payment fees, packing and the time spent on each order."]] },
  "product-margin-calculator": { how: "Enter the cost and either the price or the margin you want. The tool works out the rest: margin is profit divided by price, and markup is profit divided by cost.", faq: [
    ["What is a good margin for retail products?", "It varies a lot. Groceries may run at 2% to 5% net, while clothing and beauty often aim for a gross margin of 50% or more."],
    ["How does a discount affect margin?", "More than most people expect. With a 40% margin, a 10% discount cuts your profit by a quarter."]] },
  "selling-price-calculator": { how: "Price = total cost / (1 − target margin). If a marketplace takes a commission on the price, add that rate to the margin first, so 25% margin and 15% fees mean dividing the cost by 0.60.", faq: [
    ["Why not just add the margin to the cost?", "Adding 25% to a ₹100 cost gives ₹125, but your margin is only 20%. Dividing by 0.75 gives ₹133.33, which is a true 25%."],
    ["Should tax be included in the price?", "Work out your margin on the price before GST, then add GST at the end."]] },
  "roi-calculator": { how: "ROI = (value returned − cost) / cost × 100. Spending ₹50,000 and getting back ₹65,000 is a 30% return. The yearly figure spreads that over the time taken, so projects of different lengths can be compared.", faq: [
    ["Why look at the yearly return as well?", "A 30% gain in one year is much better than 30% in five years, which is only about 5.4% a year."],
    ["What should I include in the cost?", "Everything you spent: purchase, fees, repairs, tax and advertising. Leaving costs out makes any project look good."]] },
  "break-even-calculator": { how: "Break-even units = fixed costs / (price − variable cost per unit). With ₹1,00,000 of fixed costs, a price of ₹500 and a cost of ₹300 each, you need to sell 500 units before you make a profit.", faq: [
    ["What counts as a fixed cost?", "Costs you pay even if you sell nothing: rent, salaries, software and insurance. Materials, packing and commissions are variable."],
    ["How can I break even sooner?", "Raise the price, lower the cost of each unit or cut fixed costs. A small price rise often has the largest effect."]] },
  "business-valuation-calculator": { how: "A multiple values a business as its yearly profit (EBITDA) or sales times a number typical for its industry. The DCF method adds up future cash flows after reducing them for time and risk.", faq: [
    ["Which method should a small business use?", "Buyers of small businesses mostly use a multiple of yearly profit, often 2 to 5 times. DCF suits companies with steady, predictable cash."],
    ["Is this enough for a sale or a tax filing?", "No. It gives a starting range. For a sale, a funding round or a tax matter, get a registered valuer."]] },
  "startup-runway-calculator": { how: "Runway in months = cash in the bank / net burn, where net burn is monthly spending minus monthly income. ₹60 lakh in the bank with a ₹5 lakh net burn lasts 12 months.", faq: [
    ["How much runway should a startup keep?", "Aim for 18 months after raising money, and start the next round with at least 6 to 9 months left, because raising takes time."],
    ["What if income is growing?", "Runway gets longer than the simple figure. Plan with the simple figure anyway, so you are safe if growth slows."]] },
  "burn-rate-calculator": { how: "Gross burn is everything you spend in a month. Net burn takes away the money coming in. If you spend ₹8 lakh and earn ₹3 lakh, gross burn is ₹8 lakh and net burn is ₹5 lakh.", faq: [
    ["Which number do investors ask for?", "Net burn, because it shows how fast cash falls. They also compare it with new revenue to see how well the money is used."],
    ["Should yearly bills be included?", "Yes. Spread insurance, licences and tax over 12 months so the average is honest."]] },
  "cac-ltv-calculator": { how: "CAC is all sales and marketing cost divided by new customers. LTV is the gross profit from an average customer over the time they stay: monthly revenue × gross margin / monthly churn.", faq: [
    ["What is a good LTV to CAC ratio?", "About 3 to 1 is the usual goal. Below 1 you lose money on each customer. Far above 5 may mean you could spend more to grow."],
    ["What is payback time?", "The months needed for a customer's gross profit to cover their CAC. Under 12 months is healthy for most software companies."]] },
  "saas-pricing-calculator": { how: "Monthly recurring revenue is the number of subscribers in each plan times its price. Each month, new sign-ups are added and churned customers are taken away, which gives the growth line.", faq: [
    ["Why does growth flatten over time?", "Churn is a share of all customers. As the base grows, you lose more people each month, until losses equal new sign-ups."],
    ["Does a small change in churn matter?", "Yes. Cutting monthly churn from 5% to 2.5% doubles how long an average customer stays, from 20 months to 40."]] },
  "profit-forecast-calculator": { how: "The forecast grows your income and costs by the monthly rates you enter and takes one from the other. A 5% monthly rise compounds to about 80% in a year, so small changes in the rate matter a lot.", faq: [
    ["How do I choose a growth rate?", "Use your own last six to twelve months. Then make a careful case and a hopeful case next to the expected one."],
    ["Is profit the same as cash?", "No. Customers may pay late while your bills are due now. Keep a separate cash plan."]] },
  "commission-calculator": { how: "A flat commission is sales times a rate. With tiers, each part of the sales is paid at its own rate, much like tax slabs. Sales of ₹1.5 lakh at 5% on the first lakh and 8% above it earn ₹9,000.", faq: [
    ["Is commission paid on revenue or profit?", "Most plans use revenue because it is simple. Paying on gross profit stops sellers from giving away large discounts."],
    ["What is a draw against commission?", "An advance paid each month and taken back from later commission."]] },
  "invoice-generator": { how: "Fill in your details, the customer and the items, and the page builds an invoice you can save as a PDF. Totals and tax are added up for you as you type.", faq: [
    ["What must a GST invoice in India show?", "Your name, address and GSTIN, a serial number and date, the customer's details, HSN or SAC codes, taxable value, the rate and amount of tax, and the place of supply."],
    ["How should I number invoices?", "Use one unbroken series per financial year, such as 2026-27/001. Never use a number twice, even for a cancelled invoice."]] },
  "quote-generator": { how: "List the work or goods with quantities and rates, add your terms, and save the quote as a PDF. A quote states what you will charge before the work starts, while an invoice asks for payment.", faq: [
    ["What should every quote include?", "A date, how long the price is valid, what is and is not included, tax, and payment terms such as 50% in advance."],
    ["Is a quote legally binding?", "Once the customer accepts it, a fixed quote usually is. If the price may change, call it an estimate."]] },
  "amazon-fee-calculator": { how: "Amazon takes a referral fee that depends on the category, a closing fee, and a shipping or FBA fee that depends on size and weight. The tool takes these and your costs from the price to show your profit.", faq: [
    ["Are the fees here exact?", "They are typical figures. Amazon changes its rates and has many size bands, so check the current rate card in Seller Central before you set a price."],
    ["Is FBA cheaper than shipping myself?", "FBA often wins for small, fast-selling items. Slow sellers pay storage fees every month, which can wipe out the profit."]] },
  "flipkart-fee-calculator": { how: "Flipkart pays you the selling price minus commission, a fixed fee, a collection fee, shipping and GST on those fees. The tool adds them up so you can see the amount that reaches your bank.", faq: [
    ["Why is my payout lower than the figure here?", "Returns are the usual reason, because you may pay shipping both ways. The seller's rate card also changes by category and price band."],
    ["Can I claim back the GST on fees?", "Yes, a GST-registered seller can normally claim it as input tax credit."]] },
  "shopify-profit-calculator": { how: "For every order, the tool takes away the product cost, shipping, card processing fee and any extra Shopify fee for using another payment provider. What remains is spread against your monthly plan and advertising.", faq: [
    ["What is the extra transaction fee?", "Shopify charges it when you use an outside payment gateway instead of Shopify Payments. The rate depends on your plan."],
    ["What do new store owners miss?", "Advertising cost per order. If an ad sale costs ₹300 to win and your margin is ₹250, each order loses money."]] },
  "marketplace-fee-calculator": { how: "The same product is priced on each marketplace with that site's typical commission, fixed fee and shipping, so you can see where you keep the most.", faq: [
    ["Are these the current official rates?", "They are typical estimates. Each site sets rates by category and changes them, so confirm the numbers in your seller account."],
    ["Should I use the same price everywhere?", "Not always. A higher price can cover higher fees, but some sites lower your ranking if your product is cheaper elsewhere."]] },
  "shipping-cost-calculator": { how: "Couriers charge for the larger of real weight and volume weight. Volume weight in kg is length × width × height in cm divided by 5,000. A light 40 × 30 × 25 cm box is charged as 6 kg.", faq: [
    ["Are these live courier prices?", "No. It is an estimate from size, weight and distance. Ask your courier for a real quote, which will also include fuel and remote-area charges."],
    ["How can I cut shipping costs?", "Use a smaller box. Taking 5 cm off each side of that box lowers the charged weight from 6 kg to 3.5 kg."]] },
  "youtube-money-calculator": { how: "Earnings = views / 1,000 × RPM. RPM is what you keep per thousand views after YouTube's share. At an RPM of ₹60, one lakh views earn about ₹6,000.", faq: [
    ["What is the difference between CPM and RPM?", "CPM is what advertisers pay per thousand ad views. RPM is what you receive per thousand video views, after YouTube takes its 45% and after views with no ad."],
    ["Why do some channels earn far more per view?", "Topic and country. Finance and software ads pay much more than comedy or music, and viewers in the US are worth more to advertisers than most others."]] },
  "youtube-thumbnail-downloader": { how: "Every YouTube video has thumbnail images stored at fixed addresses built from the video ID. The tool finds the ID in your link and shows each size, up to 1280 × 720.", faq: [
    ["Why is the largest size missing?", "It only exists when the creator uploaded an image that was big enough. Older videos often stop at 480 × 360."],
    ["May I reuse someone's thumbnail?", "The picture belongs to its creator. Using it for reference is fine, but ask permission before you publish it."]] },
  "youtube-tag-generator": { how: "Enter your topic and the tool builds tags from it: the main phrase, longer versions and common search forms. Keep the ones that truly describe the video.", faq: [
    ["Do tags still matter on YouTube?", "Only a little. YouTube says the title, thumbnail and description matter more. Tags help most when people often misspell your topic."],
    ["How many tags can I add?", "All tags together can use up to 500 characters. Five to ten good ones are enough."]] },
  "youtube-title-generator": { how: "The tool places your topic into title patterns that work well on YouTube, such as how-to, list and mistake titles. Use them as a starting point and rewrite the best one in your own voice.", faq: [
    ["How long should a YouTube title be?", "The limit is 100 characters, but phones cut titles after about 50 to 60. Put the important words first."],
    ["Can I change a title after publishing?", "Yes, at any time. If a video gets shown but few people click, a new title and thumbnail are the first things to try."]] },
  "instagram-engagement-calculator": { how: "Engagement rate = (likes + comments) / followers × 100. A post with 450 likes and 30 comments on a 12,000-follower account has a rate of 4%.", faq: [
    ["What is a good rate on Instagram?", "Around 1% to 3% is common, and above 5% is strong. Small accounts usually score higher than large ones."],
    ["Should I judge an account by one post?", "No. Average the last 10 to 12 posts, and leave out any that were boosted with ads."]] },
  "tiktok-engagement-calculator": { how: "The tool adds likes, comments and shares and divides by followers. On TikTok, many people also divide by views, because most viewers do not follow the account.", faq: [
    ["What is a good TikTok engagement rate?", "Between 3% and 9% of followers is typical, and higher for small accounts."],
    ["Can I use this for Instagram Reels or YouTube Shorts?", "Yes. The sum is the same, so enter the likes, comments and shares from any short video."]] },
  "hashtag-generator": { how: "Type your topic and the AI suggests a mix of broad and narrow hashtags. Narrow tags have less competition, so a small account has a better chance of being seen there.", faq: [
    ["How many hashtags should I use?", "Three to five that match the post work better than a long list. Instagram has said the same in its advice to creators."],
    ["Are these hashtags checked for popularity?", "No. They are suggestions based on your words, not live search numbers. Search each one in the app before you use it."]] },
  "thumbnail-aspect-ratio-calculator": { how: "Aspect ratio is width divided by height in its simplest form. 1920 × 1080 is 16:9. Enter one side and the ratio, and the tool gives the other side.", faq: [
    ["Which sizes are most used?", "1280 × 720 (16:9) for YouTube, 1080 × 1350 (4:5) for an Instagram post, and 1080 × 1920 (9:16) for Reels, Shorts and Stories."],
    ["What if my picture has the wrong ratio?", "Crop it, or place it on a larger background. Stretching it makes people and text look wrong."]] },
  "influencer-rate-calculator": { how: "The estimate starts from follower count, adjusts for engagement and then for the type of post. Video usually costs more than a photo, and a story costs less.", faq: [
    ["Is there a standard price for a sponsored post?", "No. A common starting point abroad is $10 per 1,000 followers, but rates in India are often lower and depend on the topic."],
    ["What should be agreed in writing?", "The number of posts, how long they stay up, whether the brand may reuse the content, payment dates, and that the post is marked as an ad."]] },
  "cpm-calculator": { how: "CPM is the cost of 1,000 ad views: cost / impressions × 1,000. Spending ₹12,000 for 4 lakh impressions is a CPM of ₹30. Enter any two values to find the third.", faq: [
    ["Is a low CPM always good?", "No. Cheap views are wasted if nobody clicks or buys. Look at CPM together with click rate and sales."],
    ["When should I pay per click instead?", "Use CPM to make people aware of a brand. Use cost per click when you want visits or sales."]] },
};
