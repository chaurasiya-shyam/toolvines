import type { ToolGuideMap } from './types';

export const homeVehicleGuides: ToolGuideMap = {
  "property-tax-calculator": { how: "Most cities work out property tax from the built-up area, a rate per square foot for the zone, the type of use and the age of the building. The tool multiplies these to give a yearly figure.", faq: [
    ["Why is my city's bill different?", "Each municipal body has its own rates, rebates and extra charges for water or waste. Use the rate shown on your last bill for the closest answer."],
    ["Is there a discount for paying early?", "Many Indian cities give about 5% to 10% off for payment in the first months of the financial year."]] },
  "rent-vs-buy-calculator": { how: "The tool adds up what buying really costs (deposit, EMI, repairs, tax) and takes away the value of the home at the end. It compares that with rent plus what your deposit could have earned if invested.", faq: [
    ["What is the price-to-rent ratio?", "The home price divided by a year's rent. Below 15 usually favours buying, above 25 favours renting. Many large Indian cities are above 30."],
    ["How many years should I plan to stay?", "Buying has high one-time costs, so it rarely pays off if you will move within about five years."]] },
  "down-payment-calculator": { how: "The down payment is the part of the price that the bank does not lend. The tool also adds stamp duty, registration and fees, which must be paid from your own money.", faq: [
    ["How much do I need in total?", "For a ₹60 lakh home with 20% down, plan for ₹12 lakh plus roughly 7% to 10% of the price for duty, registration and other charges."],
    ["Should I use all my savings?", "No. Keep at least six months of expenses and EMIs aside for emergencies."]] },
  "rental-yield-calculator": { how: "Gross yield = yearly rent / property price × 100. Net yield first takes away repairs, tax, society charges and empty months. A ₹50 lakh flat rented at ₹15,000 a month has a gross yield of 3.6%.", faq: [
    ["What is a normal yield in India?", "Homes usually give 2% to 4% a year. Shops and offices often give 6% to 9% but can stay empty for longer."],
    ["Why buy if the yield is below a bank deposit?", "Owners also hope the price will rise. Add the expected yearly price rise to the net yield for a fair comparison."]] },
  "property-appreciation-calculator": { how: "Future value = present value × (1 + yearly growth)^years. A ₹50 lakh home growing at 6% a year is worth about ₹89.5 lakh after 10 years.", faq: [
    ["What growth rate is realistic?", "Over long periods, Indian city homes have often grown 5% to 8% a year, but some areas stood still for years. Try a low and a high figure."],
    ["Is a rise in price all profit?", "No. Take away duty, loan interest, repairs, broker fees and capital gains tax, and allow for inflation."]] },
  "construction-cost-calculator": { how: "Cost = built-up area × rate per square foot. The rate depends on the finish: basic, standard or premium. The tool then shows how the total usually divides between cement, steel, labour and finishing.", faq: [
    ["What is not included in a per square foot rate?", "Usually the land, boundary wall, borewell, lift, architect's fees and government approvals. Ask the contractor for a written list."],
    ["How much extra should I keep aside?", "Keep 10% to 15%. Prices rise during the work, and most owners change something along the way."]] },
  "home-renovation-calculator": { how: "Each job is priced by its area or number of units: flooring and painting by the square foot, doors and fittings by the piece. The tool adds the jobs you choose to give a total.", faq: [
    ["Which rooms cost the most?", "Kitchens and bathrooms, because of plumbing, tiles and fittings. Painting usually gives the biggest change for the least money."],
    ["In what order should the work be done?", "Demolition, then wiring and plumbing, plaster, tiles, carpentry and paint. Doing the floor polish last avoids damage."]] },
  "interior-cost-calculator": { how: "The estimate multiplies each room's size by a rate for the finish you choose and adds fixed items such as a modular kitchen and wardrobes.", faq: [
    ["What takes most of an interior budget?", "Woodwork. The kitchen and wardrobes together are often more than half of the total."],
    ["How can I lower the cost?", "Use laminate instead of veneer or acrylic, limit false ceilings, and keep the plumbing points where they are."]] },
  "concrete-calculator": { how: "Volume = length × width × depth. Dry material takes more room than finished concrete, so the tool multiplies by 1.54 before dividing it into cement, sand and stone by the mix ratio. One 50 kg bag of cement is about 0.035 cubic metres.", faq: [
    ["Which mix should I use?", "M20 (1 : 1.5 : 3) is the common minimum for slabs, beams and columns in homes. M15 (1 : 2 : 4) suits floors and paths. An engineer should set the mix for anything that carries load."],
    ["How many bags are in one cubic metre of M20?", "About 8 bags of 50 kg. Order 5% extra for waste."]] },
  "cement-calculator": { how: "The tool finds the volume of mortar in your wall or plaster, multiplies by about 1.33 for dry material, and divides it by the mix ratio. The cement part is then turned into 50 kg bags.", faq: [
    ["What is the usual ratio for brickwork?", "1 part cement to 6 parts sand for 9-inch walls, and 1 to 4 for thin 4.5-inch walls."],
    ["How long can I store cement?", "Use it within about three months. Keep bags off the floor and away from walls and damp. Cement with hard lumps should not be used."]] },
  "sand-calculator": { how: "Sand is worked out as its share of the dry mix. In a 1 : 1.5 : 3 concrete, sand is 1.5 parts out of 5.5. The answer is shown by volume and by weight, at about 1,600 kg per cubic metre.", faq: [
    ["How many cubic feet are in a cubic metre?", "35.3. Sand in India is often sold in units of 100 cubic feet, called a brass."],
    ["Why does damp sand measure more?", "Water pushes the grains apart, so damp sand can swell by 20% to 30%. Buy a little more if the sand is wet."]] },
  "brick-calculator": { how: "The wall volume, less doors and windows, is divided by the size of one brick with its mortar. With standard 190 × 90 × 90 mm bricks and 10 mm joints, that is 500 bricks per cubic metre.", faq: [
    ["How many bricks do I need for a 10 × 10 foot wall?", "About 465 for a 4.5-inch wall and 930 for a 9-inch wall with standard bricks. Add 5% for breakage."],
    ["Do the numbers change for concrete or AAC blocks?", "Yes, a lot. Blocks are much larger, so enter the real block size."]] },
  "tile-calculator": { how: "The area to cover is divided by the area of one tile with its gap, then extra is added for cutting. A 12 × 10 foot room needs 30 tiles of 2 × 2 feet, or 33 with 10% extra.", faq: [
    ["How much extra should I buy?", "10% for a straight layout and 15% for a diagonal one or a room with many corners. Keep a few tiles for later repairs."],
    ["Why check the batch number?", "Tiles from different batches can differ slightly in shade and size. Buy all of them from one batch."]] },
  "paint-calculator": { how: "Wall area is the room's perimeter times its height, less doors and windows. Divide by the paint's coverage, usually 10 to 12 square metres per litre for one coat, and multiply by the number of coats.", faq: [
    ["How many coats do I need?", "Two coats for most repainting. New plaster, or a dark wall turned light, needs primer first and may need a third coat."],
    ["Should I include the ceiling?", "Measure it separately as length × width, because it usually takes a different paint."]] },
  "steel-weight-calculator": { how: "The weight of a round steel bar in kg per metre is its diameter in mm squared, divided by 162. A 12 mm bar weighs 0.89 kg per metre, so a 12-metre length weighs 10.7 kg.", faq: [
    ["How much steel does a slab need?", "Roughly 80 kg per cubic metre of concrete for a slab, and 100 to 200 kg for beams and columns. The engineer's bar list gives the real figure."],
    ["Why does the delivered weight differ?", "Bars may be slightly over or under size. The Indian standard allows a few percent either way, so weigh the load."]] },
  "excavation-calculator": { how: "Volume of a pit = length × width × depth. Loose soil takes up more room than soil in the ground, so the tool adds 20% to 30% to find how much must be carted away.", faq: [
    ["How many truck loads is that?", "Divide the loose volume by the truck size. A common tipper holds about 5 to 10 cubic metres."],
    ["When is a trench unsafe?", "Anything deeper than about 1.2 to 1.5 metres can collapse. The sides must be sloped or supported before anyone goes in."]] },
  "plaster-calculator": { how: "Plaster volume = wall area × thickness. About 33% is added for dry material and some more for uneven walls. The total is then divided into cement and sand by the ratio you choose.", faq: [
    ["What thickness and mix are normal?", "12 mm in 1 : 6 for inside walls, 15 to 20 mm in 1 : 4 for outside walls, and 6 mm in 1 : 4 for ceilings."],
    ["How long should plaster be kept wet?", "At least seven days. Dry plaster cracks and falls off sooner."]] },
  "aggregate-calculator": { how: "Weight = area × depth × density. Crushed stone weighs about 1,500 to 1,600 kg per cubic metre, so a 10 × 3 metre drive laid 10 cm deep needs 3 cubic metres, or about 4.6 tonnes.", faq: [
    ["Which size of stone should I buy?", "20 mm for normal concrete, 10 mm for thin sections, and 40 mm for base layers."],
    ["Should I add extra for pressing down?", "Yes. Stone packs down under a roller, so order about 10% to 15% more."]] },
  "electricity-bill-calculator": { how: "Units used = watts × hours / 1,000. A 1,500 W air conditioner running 8 hours a day uses about 12 units a day at full power, or 360 a month. The units are then multiplied by your tariff.", faq: [
    ["Why does my bill rise faster than my use?", "Most Indian states charge by slab. After a certain number of units, each extra unit costs more."],
    ["What else is on the bill?", "A fixed charge, a fuel charge and electricity duty. These can add 10% to 25% to the cost of the units."]] },
  "power-consumption-calculator": { how: "Energy in units (kWh) = watts × hours × number of appliances / 1,000. Multiply by your price per unit to get the cost for a day, month or year.", faq: [
    ["Which appliances use the most?", "Anything that heats or cools: air conditioners, water heaters, irons and room heaters. A 2,000 W geyser used for 30 minutes a day takes 30 units a month."],
    ["Where do I find the wattage?", "On the label at the back or under the appliance. If it shows only volts and amps, multiply them."],
    ["Does a star rating matter?", "Yes. A 5-star air conditioner can use 20% to 25% less power than a 3-star model of the same size."]] },
  "solar-roi-calculator": { how: "Payback years = system cost after subsidy / yearly saving on your bill. The tool adds up savings over the panels' life and allows for panels slowly losing output, about 0.5% a year.", faq: [
    ["How long do solar panels last?", "Makers usually promise at least 80% of the first year's output after 25 years. The inverter often needs replacing after 8 to 12 years."],
    ["What is net metering?", "Your extra daytime power goes to the grid and is set against what you use at night. It makes payback much faster where it is allowed."]] },
  "solar-panel-calculator": { how: "Daily need in kWh is divided by the sun hours at your place, usually 4 to 5.5 in India, with about 20% to 25% added for losses. A home using 10 units a day needs about 2.5 to 3 kW of panels.", faq: [
    ["How much roof space do I need?", "About 80 to 100 square feet of shade-free roof for each kilowatt."],
    ["Do I need batteries?", "Only for power during cuts or off-grid use. A grid-connected system without batteries is cheaper but turns off when the grid fails."]] },
  "battery-backup-calculator": { how: "Backup hours = battery Ah × volts × usable share × inverter efficiency / load in watts. A 150 Ah, 12 V battery with a 300 W load gives about 3.5 to 4 hours.", faq: [
    ["Why do I get less backup than calculated?", "Lead-acid batteries lose capacity with age, and heavy loads drain them faster than their rating suggests. After three years, expect 70% to 80%."],
    ["Lithium or lead-acid?", "Lithium costs more but gives 80% to 90% of its rating and lasts longer. Lead-acid should be drained only to about half."]] },
  "ups-calculator": { how: "UPS size in VA = total load in watts / power factor, with 20% to 25% added as a margin. A 400 W computer set-up at a power factor of 0.7 needs about a 700 VA unit.", faq: [
    ["What is the difference between VA and watts?", "Watts are the power really used. VA is what the UPS must supply. A 1,000 VA UPS often supports only 600 to 700 watts."],
    ["Should I connect a printer or heater?", "No. Laser printers and heaters draw a large rush of power and can overload it."]] },
  "inverter-calculator": { how: "Add the watts of everything you want to run at the same time, divide by the power factor (about 0.8) and add a margin. Fans, lights and a TV using 500 W need roughly an 800 VA inverter.", faq: [
    ["Can a home inverter run a fridge or an AC?", "A fridge needs 2 to 3 times its normal power to start, so allow for that. An AC usually needs an inverter of 2.5 kVA or more with several batteries."],
    ["Sine wave or square wave?", "Choose pure sine wave. Square wave units are cheaper but make fans hum and can harm electronics."]] },
  "kw-to-hp-converter": { how: "One mechanical horsepower is 0.7457 kW, so HP = kW × 1.341. Metric horsepower (PS), used by many car makers, is a little smaller: 1 kW = 1.36 PS.", faq: [
    ["How many HP is a 100 kW car?", "134 HP, or 136 PS. Indian and European brochures often print PS, so check the unit before comparing cars."],
    ["What HP water pump is 0.75 kW?", "1 HP, which is a common size for homes."]] },
  "fuel-cost-calculator": { how: "Fuel needed = distance / mileage, and cost = fuel × price per litre. A 300 km drive at 15 km/l uses 20 litres. The total can be split between everyone in the car.", faq: [
    ["Which mileage should I enter?", "Use what you really get, which is often 15% to 25% below the maker's figure. City traffic is worse than the highway."],
    ["How can I use less fuel?", "Drive at 80 rather than 110 km/h, keep the tyres at the right pressure and take off the roof rack."]] },
  "mileage-calculator": { how: "Fill the tank, note the odometer, drive, then fill it again. Mileage = distance driven / litres in the second fill. Driving 420 km on 28 litres is 15 km/l.", faq: [
    ["Why should I use the full-tank method?", "The fuel gauge is not exact. Filling to the top twice tells you exactly how much was used."],
    ["How do I change km/l to MPG?", "Multiply by 2.352 for US gallons or 2.825 for UK gallons. 15 km/l is about 35 US MPG."]] },
  "road-trip-planner-calculator": { how: "The planner adds fuel for the whole distance, hotel nights, food and tolls, then divides by the number of travellers. Tick round trip to double the distance.", faq: [
    ["How many hours should I drive in a day?", "Six to eight hours is a safe limit, with a break every two hours. On Indian highways, plan an average speed of 50 to 60 km/h."],
    ["How do I find the tolls on my route?", "Google Maps and the government's toll information site list them. A FASTag yearly pass can cut the cost for private cars on national highways."],
    ["Can I use this for fuel cost only?", "Yes. Set nights, hotel and food to zero to see just the fuel cost per person."]] },
  "vehicle-depreciation-calculator": { how: "A new car loses the most in its first year, often 15% to 25%, and then 10% to 15% of what is left each year. The tool applies those drops year by year to show the likely value.", faq: [
    ["What affects resale value most?", "Brand, kilometres driven, service history and number of owners. In some cities, age limits on diesel and petrol cars lower the price as well."],
    ["Is this the same as the insurance value?", "No. Insurance uses IDV, set by a fixed table: 5% off up to six months old, 15% up to a year, 20% up to two years and so on to 50% at five years."]] },
  "car-affordability-calculator": { how: "A common guide is the 20/4/10 rule: put 20% down, repay within 4 years, and keep all car costs under 10% of your monthly income. The tool works back from your budget to a car price.", faq: [
    ["What do buyers forget to include?", "Insurance, fuel, servicing, parking and tyres. Together they can match the EMI."],
    ["Is the on-road price very different from the showroom price?", "Yes. Road tax, registration and insurance add about 10% to 20% in India."]] },
  "ev-charging-cost-calculator": { how: "Energy from the wall = battery size × share charged / charging efficiency. Charging a 40 kWh battery from 20% to 80% takes 24 kWh, or about 27 kWh with losses. Multiply by your price per unit.", faq: [
    ["Is public fast charging more expensive?", "Yes, often two to three times the home rate. It also wears the battery a little faster if used every day."],
    ["Why stop at 80%?", "Charging slows down sharply after 80%, and staying below it helps the battery last longer."]] },
  "ev-savings-calculator": { how: "The tool compares cost per kilometre. An EV using 15 kWh per 100 km at ₹8 a unit costs ₹1.20 per km. A petrol car at 15 km/l and ₹100 a litre costs ₹6.67. Your yearly distance turns that gap into savings.", faq: [
    ["How far must I drive for an EV to pay off?", "Divide the extra price by the saving per km. An extra ₹3 lakh at ₹5.50 a km is recovered after about 55,000 km."],
    ["What about replacing the battery?", "Most makers cover the battery for 8 years or 1.6 lakh km. Service costs are lower too, as there is no engine oil or clutch."]] },
  "land-unit-converter": { how: "The tool turns your figure into square metres and then into the unit you want. One acre is 43,560 square feet or 4,047 square metres, and one hectare is 2.47 acres. Units such as bigha and katha use the size of the state you choose.", faq: [
    ["How many square feet are in one bigha?", "It depends on the state. It is 14,400 in West Bengal and Assam and about 27,000 in Uttar Pradesh and Rajasthan, and some districts have their own size."],
    ["Which unit should I use for legal papers?", "Use the unit in the land record, and write the size in square metres or hectares beside it to avoid arguments."]] },
  "bigha-state-converter": { how: "A bigha was never one fixed size. The tool lists the size used in each state next to the others, in square feet, acres and hectares.", faq: [
    ["What is the difference between pucca and kachha bigha?", "In parts of North India a pucca bigha is about three times a kachha bigha. Always ask which one the seller means."],
    ["Is this safe to use for a sale?", "Use it as a guide. The size can change between districts, so confirm it with the local revenue office or patwari."]] },
  "land-area-calculator": { how: "Rectangles use length × width. For a plot with four uneven sides, measure all sides and one diagonal. The diagonal cuts the plot into two triangles, and Heron's formula gives the area of each.", faq: [
    ["Why do I need the diagonal?", "Four sides alone do not fix a shape: a square can be pushed into a leaning diamond with the same sides and less area. The diagonal removes the doubt."],
    ["Can I average opposite sides instead?", "That old shortcut always gives too much or the same area, never less. On a very uneven plot the error can be large."]] },
  "property-construction-calculators": { how: "FSI (also called FAR) is total built-up area divided by plot area. An FSI of 1.5 on a 2,000 square foot plot allows 3,000 square feet across all floors. Ground coverage limits how much of the plot the building may stand on.", faq: [
    ["What is the difference between carpet and built-up area?", "Carpet area is the floor you can use inside the walls. Built-up area adds the walls and balcony, and super built-up area adds a share of the lobby and stairs."],
    ["Where do I find the FSI for my plot?", "In your city's building rules. It depends on the zone and the width of the road in front."]] },
  "survey-gis-tools": { how: "Coordinates can be written as decimals (28.6139) or as degrees, minutes and seconds (28° 36′ 50″). To convert, divide minutes by 60 and seconds by 3,600 and add them. Distances use the Haversine formula for a round Earth.", faq: [
    ["How exact is the distance?", "Within about 0.5%, because the Earth is slightly flat at the poles. That is fine for planning but not for a legal survey."],
    ["How many decimals do I need?", "Five decimals of a degree is about 1 metre on the ground, and six is about 10 cm."]] },
  "government-revenue-tools": { how: "Stamp duty is a percentage of the sale price or the government's circle rate, whichever is higher. Registration is usually about 1% more. Enter your state's present rates to get the total.", faq: [
    ["Do women pay less stamp duty?", "In several states, yes. Delhi, Haryana and Uttar Pradesh are examples. The rules and limits change, so check the state's registration site."],
    ["How is profit on selling a property taxed?", "For property held over two years, the rate is 12.5% without indexation. Residents who bought before 23 July 2024 may choose 20% with indexation if that is lower."]] },
  "professional-construction-calculator": { how: "Work out the main materials for a site in one place: concrete for slabs, bricks and cement for a boundary wall, and soil to dig out or fill. Each part uses the same sums a site engineer would do by hand.", faq: [
    ["How much waste should I allow?", "About 5% for concrete and bricks, 10% for tiles and 3% for steel."],
    ["Can I build from these numbers?", "Use them for budgets and orders. The size of beams, columns and foundations must come from a structural engineer."]] },
};
