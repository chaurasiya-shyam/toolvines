import type { Tool } from '@/lib/catalog/types';

export type SeoEnrichmentMap = Record<
  string,
  Pick<Tool, 'howToSteps' | 'faq'>
>;

export const UTILITIES_DEV_SEO_MAP: SeoEnrichmentMap = {
  // ── 14 Unit Converters ──
  'temperature-converter': {
    howToSteps: [
      { name: 'Enter Temperature Value', text: 'Type any positive, zero, or negative temperature using the keyboard or preset buttons (0°C, 100°C, -40°).' },
      { name: 'Select Source and Target Scales', text: 'Choose Celsius, Fahrenheit, Kelvin, Rankine, or Reaumur, or click Swap to reverse.' },
      { name: 'Inspect All-Units Table & Benchmarks', text: 'Review absolute-zero notes, physical reference benchmarks, and export the comparison matrix as CSV.' },
    ],
    faq: [
      { question: 'Why is -40 degrees identical in Celsius and Fahrenheit?', answer: 'Because both temperature scales intersect at -40 where F = (C * 9/5) + 32 yields -40.' },
      { question: 'Does the Temperature Converter prevent temperatures below absolute zero?', answer: 'Yes. Values below 0 Kelvin (-273.15 °C) trigger a non-physical warning alert automatically.' },
      { question: 'Which temperature units are supported for scientific and industrial formulas?', answer: 'Celsius (°C), Fahrenheit (°F), Kelvin (K), Rankine (°R), and Reaumur (°Ré).' },
    ],
  },
  'length-converter': {
    howToSteps: [
      { name: 'Input Distance Value', text: 'Type any scalar measurement or switch to Feet + Inches / Yards compound helper mode.' },
      { name: 'Pick Imperial, Metric, Astronomical, or Typography Units', text: 'Convert across km, m, cm, mm, µm, nm, mile, yard, foot, inch, nautical mile, AU, light-year, pt, and px.' },
      { name: 'Compare Across All Scales', text: 'Review the multi-unit grid and export conversion rows to CSV if needed.' },
    ],
    faq: [
      { question: 'How many millimeters are in one inch using this Length Converter?', answer: 'Using the exact international inch definition since 1959, 1 inch equals exactly 25.4 millimeters.' },
      { question: 'Can I convert compound Feet and Inches directly?', answer: 'Yes. Use the built-in Feet & Inches compound input helper to sum feet and inches into meters or centimeters immediately.' },
      { question: 'Does the Length Converter support CSS pixels and typographic points?', answer: 'Yes. At standard 96 DPI reference scaling, 1 inch converts directly to 96 CSS px and 72 PostScript pt.' },
    ],
  },
  'weight-converter': {
    howToSteps: [
      { name: 'Enter Mass or Weight Value', text: 'Input a scalar weight or toggle Stones + Pounds / Pounds + Ounces helper mode.' },
      { name: 'Select Source and Target Units', text: 'Convert between kg, g, mg, µg, metric tonne, pound, ounce, UK stone, carats, short ton, and troy ounce.' },
      { name: 'Review Precision Output', text: 'Copy the formatted weight or inspect every equivalent unit in the comparison table.' },
    ],
    faq: [
      { question: 'What is the difference between an avoirdupois ounce and a troy ounce?', answer: 'A standard avoirdupois ounce is 28.3495 grams, whereas a precious-metals troy ounce is 31.1035 grams.' },
      { question: 'Can I convert UK Stones and Pounds to kilograms easily?', answer: 'Yes. Enter whole stones and remaining pounds using the Stone + Pound helper to compute exact kg.' },
      { question: 'How many metric carats equal one gram?', answer: 'One metric carat equals exactly 200 milligrams, meaning 5 carats equal 1 gram.' },
    ],
  },
  'volume-converter': {
    howToSteps: [
      { name: 'Enter Liquid or Cubic Volume', text: 'Type a volume value or select culinary presets like US Cup or Metric Tablespoon.' },
      { name: 'Distinguish US Customary vs UK Imperial Gallons', text: 'Pick exact US Gallons (3.785 L), UK Imperial Gallons (4.546 L), liters, milliliters, or cubic meters.' },
      { name: 'Copy or Export All Volume Equivalents', text: 'Copy any converted unit or download the full volume breakdown as CSV.' },
    ],
    faq: [
      { question: 'Why is a UK Imperial gallon larger than a US liquid gallon?', answer: 'A US gallon holds 3.78541 liters (231 cu in), whereas a UK Imperial gallon holds 4.54609 liters.' },
      { question: 'Are cooking tablespoons and teaspoons included in the Volume Converter?', answer: 'Yes, both metric (15 mL / 5 mL) and US customary culinary measures convert accurately.' },
      { question: 'How do liters convert to cubic meters?', answer: '1 cubic meter equals exactly 1,000 liters (1,000,000 milliliters).' },
    ],
  },
  'speed-converter': {
    howToSteps: [
      { name: 'Input Speed Reading', text: 'Enter ground, air, or nautical speed using numeric input or quick velocity presets.' },
      { name: 'Choose Speed Units', text: 'Switch between m/s, km/h, mph, knots, ft/s, Mach (sea level), and % speed of light.' },
      { name: 'View Domain Benchmarks & Copy Result', text: 'See aerodynamic speed comparisons and copy formatted speed outputs cleanly.' },
    ],
    faq: [
      { question: 'How is Mach 1 calculated in the Speed Converter?', answer: 'Mach 1 uses standard ICAO sea-level conditions (15 °C), equivalent to 340.29 m/s or ~1,225 km/h.' },
      { question: 'What is a knot in kilometers per hour?', answer: 'One international knot equals one nautical mile per hour, which is exactly 1.852 km/h.' },
      { question: 'Can this tool convert relativistic speeds as a fraction of c?', answer: 'Yes, you can convert directly to and from fractions of the vacuum speed of light (299,792,458 m/s).' },
    ],
  },
  'pressure-converter': {
    howToSteps: [
      { name: 'Enter Gauge or Absolute Pressure', text: 'Type pressure readings for hydraulics, tires, HVAC, or weather barometers.' },
      { name: 'Pick Pressure Units', text: 'Convert across Pa, hPa, kPa, MPa, bar, psi, standard atmosphere (atm), Torr, mmHg, and inHg.' },
      { name: 'Check Tire / Weather Context & Copy', text: 'Inspect all-unit pressure equivalents and export cleanly for engineering logs.' },
    ],
    faq: [
      { question: 'What is the difference between Bar and Standard Atmosphere (atm)?', answer: '1 bar is exactly 100 kPa (14.5038 psi), whereas 1 standard atmosphere is 101.325 kPa (14.6959 psi).' },
      { question: 'Are hPa and millibar (mbar) equal for weather barometry?', answer: 'Yes. 1 hectopascal (100 Pa) is numerically identical to 1 millibar.' },
      { question: 'How do Torr and mmHg compare?', answer: 'At standard conventions 1 atm equals 760 Torr, making 1 Torr approximately equal to 1 mmHg.' },
    ],
  },
  'energy-converter': {
    howToSteps: [
      { name: 'Enter Energy or Work Value', text: 'Type energy measurements from nutrition labels, physics problems, or utility bills.' },
      { name: 'Select Energy Units', text: 'Convert Joules, Kilojoules, Gram Calories, Food Calories (kcal), Watt-hours, kWh, BTU, and eV.' },
      { name: 'Inspect All-Unit Equivalents', text: 'Compare mechanical, thermal, dietary, and electrical energy values simultaneously.' },
    ],
    faq: [
      { question: 'What distinguishes a lowercase calorie (cal) from a Food Calorie (kcal)?', answer: 'One nutritional Food Calorie (Cal) equals 1 kilocalorie (1,000 thermochemical calories or ~4,184 Joules).' },
      { question: 'How many Joules are in 1 Kilowatt-hour (kWh)?', answer: 'One kWh equals 3.6 megajoules (3,600,000 Joules).' },
      { question: 'Does the Energy Converter support electronvolts (eV) for physics?', answer: 'Yes, electronvolts convert directly using exact CODATA elementary charge scaling.' },
    ],
  },
  'power-converter': {
    howToSteps: [
      { name: 'Enter Mechanical or Electrical Power', text: 'Input motor wattage, engine horsepower, or HVAC cooling capacity.' },
      { name: 'Compare Power Standards', text: 'Convert Watts, Kilowatts, Megawatts, Mechanical HP (550 ft·lbf/s), Metric PS, and BTU/hr.' },
      { name: 'Copy Engineering Output', text: 'Use quick presets or copy converted horsepower and kilowatt figures.' },
    ],
    faq: [
      { question: 'How do Mechanical Horsepower (HP) and Metric Horsepower (PS) differ?', answer: 'Mechanical HP equals ~745.7 Watts, whereas European/automotive Metric PS equals ~735.5 Watts.' },
      { question: 'How are HVAC Tons of Refrigeration converted to BTU/hr?', answer: '1 cooling Ton equals 12,000 BTU per hour (~3.517 kW).' },
      { question: 'Can I share a prefilled power conversion URL?', answer: 'Yes. Query parameters preserve your source unit, target unit, and numeric value cleanly.' },
    ],
  },
  'torque-converter': {
    howToSteps: [
      { name: 'Input Rotational Force', text: 'Enter fastener wrench specs or drivetrain output torque readings.' },
      { name: 'Select Metric or Imperial Torque Units', text: 'Convert Newton-meters (N·m), lb·ft, lb·in, kgf·m, kgf·cm, and ozf·in.' },
      { name: 'Verify Safe Fastener Spec', text: 'Cross-check precision wrench equivalents before tightening calibrated bolts.' },
    ],
    faq: [
      { question: 'How do you convert Pound-Feet (lb·ft) to Pound-Inches (lb·in)?', answer: 'Multiply lb·ft by 12 to get lb·in, useful when working with precision 1/4-inch torque wrenches.' },
      { question: 'What is 100 N·m in Foot-Pounds?', answer: '100 N·m equals approximately 73.756 lb·ft.' },
      { question: 'Does Torque Converter handle small electronics screwdrivers in ozf·in?', answer: 'Yes, ounce-force inches and kilogram-force centimeters convert directly.' },
    ],
  },
  'density-converter': {
    howToSteps: [
      { name: 'Enter Material Density', text: 'Type material mass-per-volume values or choose quick presets like Water or Steel.' },
      { name: 'Choose Density Scales', text: 'Convert across kg/m³, g/cm³ (specific gravity), kg/L, lb/ft³, and lb/in³.' },
      { name: 'Inspect Buoyancy Benchmark', text: 'See immediately whether a material floats or sinks relative to pure water (1,000 kg/m³).' },
    ],
    faq: [
      { question: 'Is g/cm³ numerically equal to kg/L?', answer: 'Yes, 1 g/cm³ equals 1 kg/L and 1,000 kg/m³.' },
      { question: 'How does the Density Converter flag water buoyancy?', answer: 'It automatically compares your converted density to freshwater at 1,000 kg/m³ to show sink vs float context.' },
      { question: 'Can I convert aerospace lb/in³ alloys directly to metric g/cm³?', answer: 'Yes, both lb/ft³ and lb/in³ convert cleanly to metric engineering units.' },
    ],
  },
  'data-storage-converter': {
    howToSteps: [
      { name: 'Enter File Size or Disk Capacity', text: 'Input numeric capacity values for RAM, SSD drives, or network payloads.' },
      { name: 'Compare Decimal SI (KB/MB/GB) vs IEC Binary (KiB/MiB/GiB)', text: 'Switch effortlessly between base-1000 drive labels and base-1024 OS sizes, plus bits/Kilobits.' },
      { name: 'Inspect Real Formatted Drive Gap', text: 'See why a 1 TB decimal drive formats to roughly 931 GiB inside operating systems.' },
    ],
    faq: [
      { question: 'Why does a 1 TB SSD show ~931 GiB in Windows or Linux?', answer: 'Drive makers use base-1000 Terabytes (10^12 bytes), whereas operating systems measure base-1024 Tebibytes/Gibibytes.' },
      { question: 'Are bits, Megabits, and Gigabits supported alongside Bytes?', answer: 'Yes, bit, Kilobit, Megabit, Gigabit, and Bytes all convert accurately for bandwidth vs storage math.' },
      { question: 'What is the IEC prefix difference between MB and MiB?', answer: '1 MB is 1,000,000 bytes (10^6), whereas 1 MiB is 1,048,576 bytes (2^20).' },
    ],
  },
  'frequency-converter': {
    howToSteps: [
      { name: 'Input Cycle Rate or Wavelength Rate', text: 'Enter clock speeds, audio frequencies, or motor RPM measurements.' },
      { name: 'Select Hertz, RPM, or rad/s', text: 'Convert Hz, kHz, MHz, GHz, Revolutions Per Minute (RPM), and radians per second.' },
      { name: 'Inspect Period Duration (T = 1/f)', text: 'View the calculated waveform cycle period alongside multi-unit equivalents.' },
    ],
    faq: [
      { question: 'How does RPM convert to Hertz (Hz)?', answer: 'One revolution per minute equals 1/60 cycles per second, so 3,600 RPM equals 60 Hz.' },
      { question: 'Can I convert Hertz to angular frequency (rad/s)?', answer: 'Yes, 1 Hz equals 2π radians per second (~6.2832 rad/s).' },
      { question: 'Does Frequency Converter calculate wave period T automatically?', answer: 'Yes, the insights panel computes exact period duration (ms/µs/ns) from your frequency.' },
    ],
  },
  'angle-converter': {
    howToSteps: [
      { name: 'Enter Planar or Surveying Angle', text: 'Input decimals or switch to DMS (Degrees / Minutes / Seconds) compound mode.' },
      { name: 'Convert Degrees, Radians, Gradians, Turns, and Arcseconds', text: 'Inspect trigonometric, CAD, and navigation equivalents simultaneously.' },
      { name: 'Copy or Export Angle Matrix', text: 'Use quick benchmarks (30°, 45°, 90°, 180°, 360°) and export CSV logs.' },
    ],
    faq: [
      { question: 'Can I enter Degrees, Minutes, and Seconds (DMS) directly?', answer: 'Yes. Toggle the DMS compound helper to convert geographic/surveying bearings directly into decimal degrees or radians.' },
      { question: 'How many radians equal a full 360-degree circle?', answer: 'A full rotation equals 2π radians (approximately 6.283185 rad) or 400 gradians.' },
      { question: 'How many arcseconds are in one degree?', answer: 'One degree contains 60 arcminutes or 3,600 arcseconds.' },
    ],
  },
  'area-converter': {
    howToSteps: [
      { name: 'Input Surface or Plot Area', text: 'Type square area measurements or enter Width x Length dimensions via the rectangular helper.' },
      { name: 'Select Metric or Land Units', text: 'Convert m², km², cm², hectares, acres, square feet, square yards, and square miles.' },
      { name: 'Compare Across All Property Units', text: 'Inspect hectares, acres, and sq ft simultaneously and export CSV sheets.' },
    ],
    faq: [
      { question: 'How many square feet are in one acre?', answer: 'One international acre equals exactly 43,560 square feet (or ~4,046.86 square meters).' },
      { question: 'How does one hectare relate to square meters and acres?', answer: '1 hectare equals 10,000 square meters (100m x 100m), which equals roughly 2.471 acres.' },
      { question: 'Can I calculate area from Length x Width inside the converter?', answer: 'Yes, the rectangle dimensions helper multiplies width and length directly into your active area units.' },
    ],
  },

  // ── 10 CSS & SVG Generators ──
  'css-box-shadow-generator': {
    howToSteps: [
      { name: 'Stack Multiple Shadow Layers', text: 'Adjust horizontal offset, vertical offset, blur, spread, inset toggle, and opacity across layers.' },
      { name: 'Preview Elevation on Light/Dark Canvas', text: 'Toggle canvas background and pick Soft Card, Hard Neobrutal, or Multi-Layer Glow presets.' },
      { name: 'Copy CSS or Tailwind Bracket Syntax', text: 'Grab clean comma-joined CSS box-shadow declarations or bracket-safe Tailwind arbitrary classes.' },
    ],
    faq: [
      { question: 'Can I combine multiple CSS box-shadow layers in one card?', answer: 'Yes. Add, toggle, and tune multiple elevation layers simultaneously to match Stripe/Linear soft depth.' },
      { question: 'How are Tailwind arbitrary box-shadow spaces handled?', answer: 'The Tailwind tab automatically joins spaces with underscores and preserves commas so JIT compilation works cleanly.' },
      { question: 'Does it support inset inner shadows?', answer: 'Yes, any layer can be toggled between drop shadow and inset inner shadow independently.' },
    ],
  },
  'css-gradient-generator': {
    howToSteps: [
      { name: 'Add & Drag Color Stop Positions', text: 'Configure 2 to N color stops, adjust each percentage stop, or reverse gradient direction.' },
      { name: 'Switch Linear, Radial, or Conic Mode', text: 'Rotate linear/conic angles or set radial shape dynamically with real-time live preview.' },
      { name: 'Copy Pure CSS or Tailwind Utilities', text: 'Export production background: linear-gradient(...) CSS or full-screen Wallpaper preview.' },
    ],
    faq: [
      { question: 'Does CSS Gradient Generator support radial and conic gradients?', answer: 'Yes. Switch seamlessly between linear, radial, and conic CSS gradient types.' },
      { question: 'Can I control exact percentage stop locations?', answer: 'Every color stop includes an individual percentage slider from 0% to 100%, plus a Reverse Stops button.' },
      { question: 'What happens when I click a preset palette like Aurora or Sunset?', answer: 'All stops update atomically to harmonious color stops that you can immediately fine-tune.' },
    ],
  },
  'glassmorphism-generator': {
    howToSteps: [
      { name: 'Tune Frosted Glass Optical Properties', text: 'Adjust backdrop blur (px), background tint color, card opacity, saturation (%), border opacity, and corner radius.' },
      { name: 'Test Against Vibrant Mesh Backdrops', text: 'Switch preview background scenes to inspect legibility across gradients, dark mesh, and photos.' },
      { name: 'Copy Cross-Browser CSS', text: 'Copy CSS with both backdrop-filter and -webkit-backdrop-filter Safari vendor prefixing.' },
    ],
    faq: [
      { question: 'Why is backdrop-saturate helpful in glassmorphism UI?', answer: 'Adding saturate(140%–180%) keeps underlying colors rich behind frosted translucency instead of looking muddy gray.' },
      { question: 'Does the generated glass card CSS support Safari?', answer: 'Yes, both standard backdrop-filter and -webkit-backdrop-filter are emitted together.' },
      { question: 'Can I edit the hex tint color directly without cursor jumping?', answer: 'Yes, the ColorInput buffers partial hex typing safely before normalizing.' },
    ],
  },
  'neumorphism-generator': {
    howToSteps: [
      { name: 'Pick Surface Color & Canvas Match', text: 'Choose soft pastel or slate base surfaces; the preview canvas matches automatically as required by soft-UI.' },
      { name: 'Select 4-Corner Light Direction & Elevation Shape', text: 'Toggle Flat, Concave, Convex, or Pressed shapes and Top-Left/Right or Bottom light sources.' },
      { name: 'Copy CSS or Underscore-Safe Tailwind Output', text: 'Export dual opposing box-shadows and gradient fills directly into your stylesheet.' },
    ],
    faq: [
      { question: 'Why must the parent canvas share the surface background in Neumorphism?', answer: 'Soft-UI highlights and dark shadows only create an extruded 3D illusion when the element and container match hue/lightness.' },
      { question: 'What is the difference between Concave and Convex shapes?', answer: 'Concave curves inward via a top-dark-to-bottom-light linear gradient, while Convex appears domed outward.' },
      { question: 'Can I change light angle from Top-Left to other corners?', answer: 'Yes, all four diagonal light sources flip light/dark X and Y shadow signs automatically.' },
    ],
  },
  'flexbox-playground': {
    howToSteps: [
      { name: 'Configure Flex Container Rules', text: 'Adjust flex-direction, justify-content, align-items, flex-wrap, and gap across items.' },
      { name: 'Customize Child Flex-Grow & Count', text: 'Add/remove boxes and click individual items to inspect or toggle per-item flex-grow: 1.' },
      { name: 'Switch Between CSS, Tailwind, and HTML Code', text: 'Load common layouts (Navbar, Center Hero, Sticky Footer) and copy clean markup.' },
    ],
    faq: [
      { question: 'Why do boxes stretch height automatically when align-items is stretch?', answer: 'Stretch matches items cleanly across the cross-axis when fixed height overrides are omitted on flex children.' },
      { question: 'Can I apply flex-grow to a specific item?', answer: 'Yes, individual item controls let you expand a single child such as a navbar spacer or main pane.' },
      { question: 'Does Flexbox Playground output Tailwind utility classes?', answer: 'Yes, switch to the Tailwind tab for flex, justify-*, items-*, and gap-* classes.' },
    ],
  },
  'css-grid-generator': {
    howToSteps: [
      { name: 'Choose Explicit Columns or Responsive Auto-Fit', text: 'Pick fixed track counts or switch to repeat(auto-fit, minmax(..., 1fr)) responsive tracks.' },
      { name: 'Adjust Row Gap, Column Gap, and Hero Span', text: 'Configure split row/column spacing and expand Card 1 across 2 columns or rows.' },
      { name: 'Copy CSS + HTML Skeleton', text: 'Pick presets (Bento, Dashboard, 3-Column) and copy clean grid container code.' },
    ],
    faq: [
      { question: 'What does Responsive Auto-Fit minmax mode generate?', answer: 'It emits repeat(auto-fit, minmax(180px, 1fr)) so grid cards wrap fluidly without extra media queries.' },
      { question: 'Can I set separate column-gap and row-gap spacing?', answer: 'Yes, adjust row and column gaps independently or equal via sliders.' },
      { question: 'Does CSS Grid Generator output HTML alongside CSS?', answer: 'Yes, use the HTML tab for semantic grid child markup.' },
    ],
  },
  'svg-blob-generator': {
    howToSteps: [
      { name: 'Customize Complexity, Contrast, and Seed', text: 'Adjust control points (3–16), edge irregularity, smooth cubic curves, or generate variations with History.' },
      { name: 'Choose Solid, Linear Gradient, or Outline Style', text: 'Pick gradient end colors or crisp outline strokes for modern hero decorations.' },
      { name: 'Download SVG File or Copy Markup', text: 'Click Download SVG for Figma/Illustrator or copy raw inline SVG paths.' },
    ],
    faq: [
      { question: 'Can I undo and revisit a previous random SVG blob?', answer: 'Yes, a visual seed history strip lets you jump back to earlier generated shapes.' },
      { question: 'Are downloaded SVG blobs smooth Catmull-Rom Bezier paths?', answer: 'Yes, points are interpolated through closed smooth cubic Bezier curves with clean 0 0 200 200 viewBoxes.' },
      { question: 'Does SVG Blob Generator support dual-color gradients?', answer: 'Yes, toggle Gradient fill to inject SVG defs linearGradient tags directly into the output.' },
    ],
  },
  'svg-wave-generator': {
    howToSteps: [
      { name: 'Pick Smooth Sine, Sharp Zigzag, or Layered Waves', text: 'Choose wave geometry, amplitude height, frequency cycles, and phase shift slider.' },
      { name: 'Stack Semi-Transparent Depth Layers', text: 'Toggle 1, 2, or 3 stacked layers with staggered horizontal phase and bottom/top flip.' },
      { name: 'Export Section Divider SVG', text: 'Download the section divider SVG asset or copy responsive preserveAspectRatio=none markup.' },
    ],
    faq: [
      { question: 'Can I generate layered transparent waves for hero footers?', answer: 'Yes, set Layers to 2 or 3 to render stacked semi-transparent waves cleanly.' },
      { question: 'How do I use the wave as a top section divider instead of bottom?', answer: 'Enable Top / Flipped orientation to mirror paths cleanly to the upper edge.' },
      { question: 'Does SVG Wave Generator support sharp geometric peaks?', answer: 'Yes, switch between Smooth Curve and Sharp / Angular modes.' },
    ],
  },
  'css-animation-generator': {
    howToSteps: [
      { name: 'Choose Animation Preset & Easing Curve', text: 'Select Bounce, Pulse, Shake, Float, Spin, or Fade-In-Up presets and cubic-bezier timing.' },
      { name: 'Configure Fill Mode, Direction, and Iterations', text: 'Customize duration (s), delay (s), alternate vs normal direction, and forwards fill-mode.' },
      { name: 'Copy @keyframes CSS or Tailwind Snippet', text: 'Grab full CSS @keyframes rules or Tailwind v3/v4 extend config snippets.' },
    ],
    faq: [
      { question: 'What does animation-fill-mode: forwards do?', answer: 'Forwards keeps the animated element styled at its 100% keyframe state once playback finishes.' },
      { question: 'Can I preview animation direction alternate vs normal?', answer: 'Yes, the live preview immediately reflects direction, delay, duration, and cubic-bezier easing.' },
      { question: 'Does it include Tailwind keyframes syntax?', answer: 'Yes, switch to the Tailwind tab for theme.extend.keyframes configuration.' },
    ],
  },
  'css-button-generator': {
    howToSteps: [
      { name: 'Select Button Variant (Solid, Outline, Ghost, Glass)', text: 'Pick starting UI style and tune padding X/Y, border radius, and font weight.' },
      { name: 'Test Live Hover & Active States', text: 'Hover the live preview button or toggle Simulate Hover to inspect elevation lift and focus shadow.' },
      { name: 'Copy CSS, Tailwind, or HTML', text: 'Export production CSS with :hover/:active pseudo-classes or ready Tailwind utility classes.' },
    ],
    faq: [
      { question: 'Are :hover and :active states included in the generated button CSS?', answer: 'Yes, every button outputs base, :hover translate/darken, and :active press rules automatically.' },
      { question: 'Can I switch between Solid, Outline, and Ghost buttons?', answer: 'Yes, all four button variants dynamically update borders, fills, and hover transitions.' },
      { question: 'Does the button generator export Tailwind utility strings?', answer: 'Yes, select the Tailwind tab to copy ready-to-paste Tailwind classes.' },
    ],
  },

  // ── 11 Security & Encoding Tools ──
  'aes-encryption-decryption': {
    howToSteps: [
      { name: 'Pick Encrypt or Decrypt Direction', text: 'Choose AES-256-GCM + PBKDF2 (Recommended) or classic AES-128/192/256 CBC/ECB modes.' },
      { name: 'Provide Secret Key / Passphrase & IV', text: 'Enter your passphrase or generate random cryptographically secure Key and 16-byte IV.' },
      { name: 'Copy Base64 or Hex Ciphertext', text: 'Copy packed encrypted payload cleanly; wrong keys or tampered bytes report strict integrity errors.' },
    ],
    faq: [
      { question: 'Why is AES-256-GCM with PBKDF2 recommended over AES-ECB?', answer: 'AES-GCM provides authenticated encryption (detecting tampering automatically) paired with random salt + IV per run via Web Crypto PBKDF2 (100k iterations).' },
      { question: 'What happens if the wrong key decrypts AES-CBC ciphertext?', answer: 'Strict PKCS#7 padding validation detects corrupted padding bytes and raises an explicit decryption error.' },
      { question: 'Are plaintext secrets ever sent to a backend?', answer: 'No. Both Web Crypto AES-GCM and pure JS AES-CBC run 100% locally in browser memory.' },
    ],
  },
  'hmac-generator': {
    howToSteps: [
      { name: 'Enter Message & Shared Secret Key', text: 'Paste webhook body or API string-to-sign along with your UTF-8 secret key.' },
      { name: 'Select HMAC Hash & Output Encoding', text: 'Compute RFC 2104 HMAC-SHA256, SHA-512, SHA-384, SHA-1, or HMAC-MD5 in hex, HEX, Base64, or Base64URL.' },
      { name: 'Verify Expected Signature', text: 'Paste an incoming webhook header signature to verify exact match instantaneously.' },
    ],
    faq: [
      { question: 'Which HMAC algorithms are supported natively?', answer: 'HMAC-SHA256, HMAC-SHA512, HMAC-SHA384, and HMAC-SHA1 run via Web Crypto SubtleCrypto, alongside UTF-8 HMAC-MD5.' },
      { question: 'Can I verify Stripe, GitHub, or Slack style Base64/Hex webhook signatures?', answer: 'Yes, paste the expected signature into Verify Expected Signature for immediate match feedback.' },
      { question: 'Does HMAC Generator handle Unicode and emoji UTF-8 payloads?', answer: 'Yes, both keys and messages are UTF-8 encoded identically to Node.js crypto.createHmac.' },
    ],
  },
  'hash-generator': {
    howToSteps: [
      { name: 'Paste Text or Upload File', text: 'Enter UTF-8 text or switch to File Checksum to drop local binaries.' },
      { name: 'Compare MD5, SHA-1, SHA-256, SHA-384 & SHA-512', text: 'Generate all five message digests simultaneously in hex, HEX, Base64, or Base64URL.' },
      { name: 'Verify Release Checksum', text: 'Paste an official publisher hash into Verify Against Expected Hash for instant pass/fail status.' },
    ],
    faq: [
      { question: 'Are uploaded files sent to a server for checksum calculation?', answer: 'No. Files are read directly in memory via FileReader / ArrayBuffer and hashed via Web Crypto.' },
      { question: 'Do UTF-8 non-ASCII characters produce standard SHA-256 and MD5 hashes?', answer: 'Yes, strings are UTF-8 encoded before hashing so output matches OpenSSL, Linux sha256sum, and Python hashlib.' },
      { question: 'Can I format hash output as Base64 instead of Hex?', answer: 'Yes, switch Format between hex, HEX, Base64, and Base64URL.' },
    ],
  },
  'sha256-generator': {
    howToSteps: [
      { name: 'Provide Text or Upload File', text: 'Type text payload or select File Checksum for binary integrity verification.' },
      { name: 'Select Digest Output Encoding', text: 'Pick lowercase hex, uppercase HEX, Base64, or URL-safe Base64URL.' },
      { name: 'Verify Expected Checksum', text: 'Paste a known SHA-256 digest to confirm an exact match with one glance.' },
    ],
    faq: [
      { question: 'Does SHA-256 Generator match OpenSSL and sha256sum on UTF-8 input?', answer: 'Yes, input strings are encoded as UTF-8 bytes prior to Web Crypto SHA-256 digest calculation.' },
      { question: 'Can I hash large local downloads with File Checksum?', answer: 'Yes, local files hash client-side in your browser using SubtleCrypto.' },
      { question: 'What is the length of a SHA-256 digest?', answer: '256 bits, represented as 64 hexadecimal characters or 44 Base64 characters.' },
    ],
  },
  'md5-generator': {
    howToSteps: [
      { name: 'Enter Text or Upload File', text: 'Input string data or switch to File Checksum to inspect legacy MD5 file signatures.' },
      { name: 'Pick Output Case or Base64 Format', text: 'Toggle between lowercase hex, uppercase HEX, Base64, and Base64URL.' },
      { name: 'Cross-Check Expected Hash', text: 'Paste expected MD5 checksums (such as S3 ETag values) for instant match verification.' },
    ],
    faq: [
      { question: 'Is MD5 still safe for passwords or digital signatures?', answer: 'No. MD5 has known collision attacks and should only be used for non-cryptographic checksums and legacy compatibility — use SHA-256 or HMAC-SHA256 for security.' },
      { question: 'Does MD5 Generator properly encode accented characters and emoji?', answer: 'Yes, UTF-8 byte normalization ensures multi-byte Unicode input matches PHP md5() and Linux md5sum.' },
      { question: 'Why is MD5 always 32 hex characters?', answer: 'MD5 always outputs a fixed 128-bit digest (16 bytes = 32 hex digits).' },
    ],
  },
  'uuid-generator': {
    howToSteps: [
      { name: 'Pick Identifier Standard (v4, v7, ULID, NanoID)', text: 'Choose random UUID v4, time-sortable UUID v7, 26-char ULID, or compact NanoID.' },
      { name: 'Select Casing & Bulk Batch Size', text: 'Format as lowercase, UPPERCASE, compact (no hyphens), or URN across 1 to 500 IDs.' },
      { name: 'Copy or Download CSV / JSON', text: 'Copy newline-delimited IDs or export structured CSV and JSON arrays.' },
    ],
    faq: [
      { question: 'When should I choose UUID v7 or ULID instead of UUID v4?', answer: 'UUID v7 and ULID embed a millisecond timestamp prefix so primary keys insert sequentially into PostgreSQL/MySQL B-tree indexes without fragmentation.' },
      { question: 'Are these UUIDs generated with a cryptographically secure RNG?', answer: 'Yes. Every random bit comes directly from window.crypto.getRandomValues().' },
      { question: 'What is the maximum batch count supported?', answer: 'You can generate up to 500 unique identifiers per click and download as .txt, .csv, or .json.' },
    ],
  },
  'password-generator': {
    howToSteps: [
      { name: 'Set Length & Character Rules', text: 'Slide length between 6 and 64 characters and toggle Uppercase, Lowercase, Digits, and Symbols.' },
      { name: 'Exclude Ambiguous Look-Alike Characters', text: 'Keep Exclude Ambiguous enabled to omit O/0/I/l/1/| for easier manual typing.' },
      { name: 'Inspect Entropy Bits & Copy', text: 'Review computed entropy bits and copy directly via CSPRNG without modulo bias.' },
    ],
    faq: [
      { question: 'Does Password Generator guarantee at least one character from every selected set?', answer: 'Yes. After selecting one guaranteed character from each active set, remaining slots are uniformly shuffled using Fisher-Yates CSPRNG.' },
      { question: 'Why use rejection sampling instead of modulo on crypto.getRandomValues()?', answer: 'Simple remainder division introduces subtle character frequency bias when pool size does not divide 2^32 evenly; rejection sampling keeps probabilities mathematically uniform.' },
      { question: 'What entropy score is recommended for master passwords?', answer: 'Aim for at least 80+ bits of entropy (14–16+ mixed characters or 4–5 random passphrase words).' },
    ],
  },
  'password-strength-checker': {
    howToSteps: [
      { name: 'Type or Paste Candidate Password', text: 'Audits run completely locally in browser memory — use Show/Hide toggle to inspect masked input.' },
      { name: 'Review Effective Entropy & Pattern Warnings', text: 'Check dictionary/leetspeak detection, sequential walks (qwerty/123), and repeated characters.' },
      { name: 'Estimate Crack Resistance', text: 'Review offline GPU brute-force crack estimate alongside the 0–100 score.' },
    ],
    faq: [
      { question: 'Why does P@$$w0rd123! trigger warnings despite having symbols and numbers?', answer: 'Attackers normalize common leet substitutions (@->a, $->s, 0->o) and sequential runs (123), dramatically lowering real crack resistance compared to naive character-count rules.' },
      { question: 'Is my password ever logged or transmitted anywhere?', answer: 'Never. Entropy scoring and pattern analysis execute strictly in client-side JavaScript.' },
      { question: 'What score qualifies as Very Strong?', answer: 'Scores of 75–100 with 60+ effective entropy bits and zero dictionary/walk penalties.' },
    ],
  },
  'jwt-decoder': {
    howToSteps: [
      { name: 'Paste Base64URL JWT String', text: 'Header, Payload, and Signature segments automatically highlight cleanly in distinct colors.' },
      { name: 'Inspect Readable Claim Timestamps', text: 'Review decoded JSON header/payload plus automatic UTC & local conversions for iat, nbf, and exp.' },
      { name: 'Verify HMAC Signature (Optional)', text: 'Enter your shared secret for HS256, HS384, or HS512 tokens to verify integrity via Web Crypto.' },
    ],
    faq: [
      { question: 'Can JWT Decoder verify HS256/HS384/HS512 signatures cryptographically?', answer: 'Yes. Enter the shared HMAC secret key and Web Crypto verifies the signature signature bytes against Header.Payload.' },
      { question: 'Why does an RS256 token show Unverified without a secret?', answer: 'Asymmetric RSA/ECDSA JWTs require the issuer public JWK/certificate for signature verification; decoding claims itself works offline.' },
      { question: 'Does JWT Decoder handle UTF-8 Unicode claims properly?', answer: 'Yes, base64url segments are decoded via TextDecoder UTF-8 so international names and symbols display cleanly.' },
    ],
  },
  'jwt-generator': {
    howToSteps: [
      { name: 'Pick HS256, HS384, or HS512 Algorithm', text: 'Select the HMAC hash strength and edit Header/Payload JSON directly.' },
      { name: 'Inject Standard Claims with One Click', text: 'Click +iat now, +exp 1h, or +exp 24h to append valid Unix numeric date claims.' },
      { name: 'Sign Live via Web Crypto', text: 'Copy or download the signed Base64URL JWT immediately — verifiable in JWT Decoder or backend auth servers.' },
    ],
    faq: [
      { question: 'Does JWT Generator create real verifiable HMAC signatures?', answer: 'Yes. Tokens are signed natively with Web Crypto crypto.subtle HMAC-SHA256/384/512 and pass real verification.' },
      { question: 'Should I put production API signing secrets in browser demos?', answer: 'Never expose production signing secrets in untrusted environments — use dev/staging secrets when testing client-side.' },
      { question: 'Are non-ASCII UTF-8 strings in JWT claims encoded correctly?', answer: 'Yes, JSON strings are UTF-8 encoded before Base64URL normalization.' },
    ],
  },
  'url-parser': {
    howToSteps: [
      { name: 'Paste Any URL with Scheme Prefix', text: 'Parse protocol, username, hostname, port, pathname, query parameters, and #hash fragment.' },
      { name: 'Edit Segments & Query Keys Interactively', text: 'Add, modify, or delete query parameters or hostname/port fields and copy the rebuilt URL.' },
      { name: 'Toggle Decoded vs Raw Values', text: 'Inspect percent-encoded parameters cleanly decoded or download parsed URL metadata as JSON.' },
    ],
    faq: [
      { question: 'Can I edit URL port, username, and #hash fields visually?', answer: 'Yes. Every WHATWG URL component updates live cleanly in the interactive editor panel.' },
      { question: 'How does Query Param editing handle special characters?', answer: 'URLSearchParams automatically percent-encodes spaces, symbols, and international text cleanly.' },
      { question: 'Can I export parsed URL parts as JSON?', answer: 'Yes, click the JSON download button or Copy button inside the parsed output panel.' },
    ],
  },

  // ── 12 Demo & DeveloperToolsEngine Batch 2 Tools ──
  'demo-formatter': {
    howToSteps: [
      { name: 'Pick Language or Leave Auto-Detect', text: 'Select JavaScript, CSS, HTML, XML, SQL, or JSON — or let Auto-Detect classify the input.' },
      { name: 'Configure Indent Spaces & Max Length', text: 'Choose 2, 4, or 8 spaces indentation cleanly with string-safe tokenizing.' },
      { name: 'Format, Copy, or Download Code', text: 'Review formatted line count and export with matching file extension.' },
    ],
    faq: [
      { question: 'Why is Quick Code Formatter safe on JavaScript and CSS string literals?', answer: 'Unlike naive brace-replacement loops, it uses tokenizing formatters that leave colons, braces, and HTML tags inside strings untouched.' },
      { question: 'Does HTML formatting inside Quick Code Formatter protect <pre> blocks?', answer: 'Yes, <pre>, <script>, <style>, and <textarea> inner spacing remain preserved verbatim.' },
      { question: 'Which code languages can Quick Code Formatter beautify?', answer: 'JavaScript/TypeScript, CSS/SCSS, HTML5, XML/SVG, SQL, and JSON.' },
    ],
  },
  'demo-minifier': {
    howToSteps: [
      { name: 'Select Source Language', text: 'Auto-detect or manually choose JavaScript, CSS, HTML, XML, SQL, or JSON.' },
      { name: 'Toggle Comment Preservation (HTML/XML)', text: 'Decide whether HTML/XML comments stay intact while safely compressing markup and scripts.' },
      { name: 'Inspect Byte Savings & Download', text: 'Check exact original vs minified bytes and percentage compression saved.' },
    ],
    faq: [
      { question: 'Does Quick Code Minifier avoid stripping URLs like https:// or string spaces?', answer: 'Yes. Tokenized JS and CSS minifiers skip quoted string literals, template literals, and license /*! comments cleanly.' },
      { question: 'How much size savings does minification report?', answer: 'A live badge displays original UTF-8 bytes, compressed bytes, and percentage saved.' },
      { question: 'Is XML CDATA content preserved when minifying?', answer: 'Yes, <![CDATA[...]]> sections are masked and restored completely unmodified.' },
    ],
  },
  'js-formatter': {
    howToSteps: [
      { name: 'Paste JavaScript Code', text: 'Paste minified bundles, snippets, or upload a .js file directly from disk.' },
      { name: 'Choose Beautify or Minify & Indent Spaces', text: 'Toggle between 2/4/8-space indentation or whitespace-stripped production minification.' },
      { name: 'Copy or Download Clean JS', text: 'Export formatted .js code while preserving string literals, regexes, and template strings.' },
    ],
    faq: [
      { question: 'Does JS Formatter safely keep URLs and regexes intact when stripping comments?', answer: 'Yes, the stateful scanner tracks string quotes and template backticks before scanning // line comments.' },
      { question: 'Can I switch between Beautify and Minify inside JS Formatter?', answer: 'Yes, both Beautify / Format and Minify modes run in one click.' },
      { question: 'Are /*! license banner comments kept during JS minification?', answer: 'Yes, JSDoc/license /*! comments are preserved cleanly.' },
    ],
  },
  'html-formatter': {
    howToSteps: [
      { name: 'Paste HTML5 Snippet or Document', text: 'Paste raw HTML or click Sample / Upload to load markup.' },
      { name: 'Beautify or Minify Markup', text: 'Indent nested tags neatly with HTML5 void-tag awareness while keeping <pre>/<script>/<style> intact.' },
      { name: 'Inspect Sandboxed Preview', text: 'Toggle Sandboxed Preview (iframe sandbox="") to inspect rendered markup safely.' },
    ],
    faq: [
      { question: 'Does HTML Formatter break indentation inside <pre>, <script>, or <style> tags?', answer: 'No. Raw-text elements are masked prior to whitespace normalization and restored verbatim.' },
      { question: 'Is the HTML preview safe for untrusted snippets?', answer: 'Yes, the live preview renders inside an empty-sandbox iframe blocking script execution.' },
      { question: 'Which self-closing HTML5 void elements are handled cleanly?', answer: 'All standard HTML5 void tags including br, hr, img, input, meta, link, and source.' },
    ],
  },
  'xml-formatter': {
    howToSteps: [
      { name: 'Paste XML, RSS, SVG, or Maven POM', text: 'Enter unformatted XML text or load an XML sample document.' },
      { name: 'Format Without HTML Void Tag Bugs', text: 'Containers like <link> and <meta> indent properly as paired XML elements, preserving CDATA sections.' },
      { name: 'Check Live Well-Formed Status', text: 'DOMParser validation shows root tag, total element count, or XML syntax warnings immediately.' },
    ],
    faq: [
      { question: 'Why shouldn’t HTML formatters be used on RSS or Maven XML files?', answer: 'HTML formatters treat <link> and <meta> as void self-closing tags, breaking indentation for XML elements that contain text or child nodes.' },
      { question: 'Are <![CDATA[...]]> blocks left untouched by XML Formatter?', answer: 'Yes, CDATA blocks are masked so inner HTML or code never gets mangled.' },
      { question: 'Does XML Formatter validate well-formedness simultaneously?', answer: 'Yes, a real-time badge reports whether DOMParser accepts the document cleanly.' },
    ],
  },
  'xml-validator': {
    howToSteps: [
      { name: 'Paste or Upload XML Document', text: 'Load .xml feeds, config files, or SVG documents for DOMParser validation.' },
      { name: 'Review Structural Summary or Syntax Errors', text: 'Inspect exact element counts and root tags on valid XML, or exact DOMParser diagnostics on broken markup.' },
      { name: 'Auto-Beautify or Download Clean XML', text: 'Click Auto-Beautify XML to indent the input in place or export clean XML directly.' },
    ],
    faq: [
      { question: 'Does XML Validator download actual XML instead of status messages?', answer: 'Yes, clicking Download exports beautified XML source rather than validation banner text.' },
      { question: 'How does XML Validator parse documents?', answer: 'It uses the browser native DOMParser(code, application/xml) engine locally.' },
      { question: 'Can I fix indentation inside XML Validator?', answer: 'Yes, click Auto-Beautify XML right above the input editor.' },
    ],
  },
  'curl-generator': {
    howToSteps: [
      { name: 'Set Method, URL & Query Parameters', text: 'Enter target URL, build key=value query params, or click Paste cURL Command to import existing scripts.' },
      { name: 'Add Headers, JSON Body & Flags', text: 'Configure headers and toggle -L (follow redirects), -i (response headers), or -k (insecure TLS).' },
      { name: 'Copy POSIX-Safe cURL Command', text: 'Copy clean bash commands with properly escaped single quotes and no dangling trailing backslashes.' },
    ],
    faq: [
      { question: 'Can I import an existing curl command back into the visual builder?', answer: 'Yes. Click Paste cURL Command to parse method, URL, -H headers, -d body, and -L/-i/-k flags automatically.' },
      { question: 'How does cURL Generator handle single quotes inside JSON bodies or tokens?', answer: 'Values are POSIX shell-quoted safely using escaped quotes instead of breaking bash commands.' },
      { question: 'Does it avoid dangling backslashes when headers are empty?', answer: 'Yes, trailing line continuations only emit when subsequent flags or body lines follow.' },
    ],
  },
  'api-request-builder': {
    howToSteps: [
      { name: 'Compose Request URL, Query Params & Headers', text: 'Choose HTTP verb, append query strings, headers, or import from cURL.' },
      { name: 'Validate JSON Request Body', text: 'Write JSON payloads with instant syntax warning checks before code generation.' },
      { name: 'Generate Multi-Language Code or Send Live Request', text: 'Export Fetch, Axios, Node Fetch, Python Requests, or Go net/http code, or test endpoints live.' },
    ],
    faq: [
      { question: 'Which programming languages can API Request Builder export?', answer: 'Browser Fetch API, Axios, Node Fetch, Python requests, and Go net/http.' },
      { question: 'Can I send a real HTTP request directly from API Request Builder?', answer: 'Yes, click Send Live Request to measure status code, latency ms, and response body for CORS-enabled APIs.' },
      { question: 'What happens if my request JSON body has a syntax typo?', answer: 'The builder flags Invalid JSON cleanly so you avoid pasting broken JavaScript objects into your app.' },
    ],
  },
  'http-header-parser': {
    howToSteps: [
      { name: 'Paste Raw HTTP/1.1 or HTTP/2 Headers', text: 'Include status lines (HTTP/1.1 200 OK), HTTP/2 pseudo-headers (:method, :path), or response headers.' },
      { name: 'Review Parsed Table & Descriptions', text: 'Inspect key/value rows alongside standard RFC explanations.' },
      { name: 'Run Automatic Security & CORS Audit', text: 'Verify HSTS, CSP, X-Content-Type-Options, Set-Cookie HttpOnly/Secure flags, and wildcard CORS rules.' },
    ],
    faq: [
      { question: 'Does HTTP Header Parser detect CORS and cookie security issues?', answer: 'Yes. Response headers are automatically audited for HSTS, CSP, nosniff, Set-Cookie flags, and invalid Allow-Origin: * + Credentials combinations.' },
      { question: 'Are HTTP/2 pseudo-headers like :authority and :status supported?', answer: 'Yes, colon-prefixed HTTP/2 pseudo-headers parse accurately without splitting at column zero.' },
      { question: 'Can I export parsed HTTP headers as JSON?', answer: 'Yes, click Download to save structured headers and security audit findings.' },
    ],
  },
  'user-agent-parser': {
    howToSteps: [
      { name: 'Click My Browser or Paste Any UA String', text: 'Inspect your own navigator.userAgent immediately or test crawler and mobile User-Agent strings.' },
      { name: 'Inspect Parsed Breakdown Cards', text: 'Review Browser/Client, OS, Rendering Engine, Device Type, CPU Architecture, and Bot classification.' },
      { name: 'Copy or Export Structured JSON', text: 'Download parsed User-Agent metadata cleanly for analytics debugging or bot filtering.' },
    ],
    faq: [
      { question: 'Can User-Agent Parser detect search crawlers, AI bots, and CLI clients?', answer: 'Yes, it identifies Googlebot, Bingbot, GPTBot, ClaudeBot, curl, Postman, and python-requests separately from human browsers.' },
      { question: 'Does it distinguish Brave, Vivaldi, Edge, Firefox, Chrome, and Safari?', answer: 'Yes, modern Chromium derivatives, Gecko, and WebKit mobile browsers resolve in dedicated cards.' },
      { question: 'How can I test my current device User-Agent in one click?', answer: 'Click the My Browser button above the input box to load navigator.userAgent immediately.' },
    ],
  },
  'color-picker': {
    howToSteps: [
      { name: 'Pick Color Visually or Edit HEX / RGB / HSL', text: 'Type hex, tweak RGB (0–255), or dial HSL sliders bidirectionally with instant swatch preview.' },
      { name: 'Explore Color Harmonies & Tailwind Shades', text: 'Click any Complementary, Analogous, Triadic, or Tailwind 50–950 shade swatch to jump instantly.' },
      { name: 'Copy OKLCH, HSL, RGB, HSB, or CMYK Codes', text: 'Copy CSS Color 4 oklch(), hsl(), rgb(), HEX, or print CMYK values cleanly.' },
    ],
    faq: [
      { question: 'Does Color Picker compute modern CSS OKLCH color values?', answer: 'Yes, OKLCH (Lightness %, Chroma, Hue) displays alongside HEX, RGB, HSL, HSB, and CMYK.' },
      { question: 'Can I edit RGB or HSL channel numbers back into Hex?', answer: 'Yes, HEX, RGB, and HSL inputs stay 100% synchronized in both directions.' },
      { question: 'How is the Tailwind 50–950 shade palette generated?', answer: 'It steps lightness perceptually across your base hue/saturation so you can copy consistent UI scales quickly.' },
    ],
  },
  'color-contrast-checker': {
    howToSteps: [
      { name: 'Set Foreground & Background Hex Colors', text: 'Type 3- or 6-digit hex values or use color pickers — Swap Colors reverses contrast instantaneously.' },
      { name: 'Audit All WCAG 2.1 Level Badges', text: 'Check AA Normal (4.5:1), AA Large (3.0:1), UI Components (3.0:1), and AAA thresholds.' },
      { name: 'Auto-Fix Accessibility Failures', text: 'Click Fix for AA or Fix for AAA to shift foreground lightness to the nearest compliant shade.' },
    ],
    faq: [
      { question: 'What happens if I am halfway through typing a hex code like #4f?', answer: 'Contrast calculations safely validate complete #RGB/#RRGGBB values instead of showing NaN ratios.' },
      { question: 'How does the Fix for AA button adjust failing colors?', answer: 'It searches lightness steps along your chosen hue and saturation until WCAG 4.5:1 (or 7.0:1 for AAA) is reached.' },
      { question: 'What contrast ratio is required for UI buttons, icons, and input borders?', answer: 'WCAG 2.1 Success Criterion 1.4.11 requires at least 3.0:1 for non-text UI components and graphical objects.' },
    ],
  },

  // ── 9 Standalone Utilities ──
  'random-curiosity-generator': {
    howToSteps: [
      { name: 'Filter by Topic or View Today’s Pick', text: 'Browse all 24 curated facts or filter by Science, Tech, Finance, Space, History, or Health.' },
      { name: 'Play Myth vs. Fact Quiz Mode', text: 'Switch to Myth vs. Fact Quiz to test intuition with live score tracking and explanations.' },
      { name: 'Jump Straight into Related Calculators', text: 'Use embedded calculator links on cards to explore compound interest, temperatures, or leap years firsthand.' },
    ],
    faq: [
      { question: 'How are Favorites saved in Random Curiosity Generator?', answer: 'Saved heart cards persist in your browser localStorage so you can revisit them anytime.' },
      { question: 'Does Today’s Pick stay consistent all day?', answer: 'Yes, the default initial card uses your current calendar date deterministically while Random shuffles freely.' },
      { question: 'Where do the tool links on each curiosity card go?', answer: 'Each card links directly to a relevant ToolVines calculator (e.g. SIP, Compound Interest, Data Storage, Solar System Explorer).' },
    ],
  },
  'flight-jetlag-optimizer': {
    howToSteps: [
      { name: 'Set Departure & Arrival IANA Timezones', text: 'Pick origin/destination cities (or Swap Timezones), departure time, normal wake time, and flight duration.' },
      { name: 'Inspect Circadian Shift & Body Clock Arrival', text: 'View shortest wrapped circadian shift (crossing the Date Line cleanly) and arrival day offsets.' },
      { name: 'Follow Your Day-by-Day Light & Sleep Plan', text: 'Review bright-light exposure, caffeine cutoff, and target bedtime schedule across adaptation days.' },
    ],
    faq: [
      { question: 'How does Flight Jetlag Optimizer calculate shortest circadian shift across the Date Line?', answer: 'Clock differences greater than 12 hours (such as Honolulu to Tokyo) wrap cleanly into [-12h, +12h] reflecting true biological adjustment.' },
      { question: 'Does Body Clock arrival preserve half-hour timezone offsets like Asia/Kolkata?', answer: 'Yes, exact hour and minute precision is maintained across every UTC offset.' },
      { question: 'Why are eastward flights generally harder to adjust to than westward flights?', answer: 'The human circadian rhythm averages slightly over 24 hours, making delaying sleep westward naturally easier than advancing sleep eastward.' },
    ],
  },
  'currency-converter': {
    howToSteps: [
      { name: 'Enter Amount & Select Currencies', text: 'Search/pick from 40+ baseline & 150+ live currencies with Swap Currencies support.' },
      { name: 'Include Bank / Card FX Spread (Optional)', text: 'Add a 0%–25% markup percentage or custom manual rate to reflect real travel card pricing.' },
      { name: 'Scan Quick Multi-Currency Matrix', text: 'Compare converted totals across USD, EUR, GBP, INR, JPY, CAD, AUD, AED, and SGD at a glance.' },
    ],
    faq: [
      { question: 'Where do live currency exchange rates come from and how often are they cached?', answer: 'Rates fetch client-side from open.er-api.com (with Frankfurter fallback) and cache locally for 12 hours with one-click Refresh.' },
      { question: 'Can I simulate my credit card’s 2.5% foreign transaction fee?', answer: 'Yes, enter your bank markup in Bank / Card FX Spread (%) to compute true out-of-pocket conversion.' },
      { question: 'Does Currency Converter still work when offline?', answer: 'Yes, it automatically uses your latest localStorage cached rates or built-in fallback rates when disconnected.' },
    ],
  },
  'time-duration-calculator': {
    howToSteps: [
      { name: 'Set Start & End Timestamps and Timezone', text: 'Pick Start/End date-times or click Now / Swap across Local, UTC, or any IANA timezone.' },
      { name: 'Inspect Calendar & Workday Breakdown', text: 'View exact Years/Months/Days calendar span, Monday–Friday workdays, total hours, minutes, and seconds.' },
      { name: 'Add or Subtract Durations & Restore History', text: 'Switch to Add / Subtract Time or click saved history items to restore previous queries.' },
    ],
    faq: [
      { question: 'Does Time Duration Calculator handle daylight-saving timezone transitions accurately?', answer: 'Yes, IANA wall-clock inputs convert cleanly to UTC instants respecting DST transitions in both cities.' },
      { question: 'How are Weekdays (Mon–Fri) counted between Start and End dates?', answer: 'Calendar date walking counts inclusive business weekdays separately from Saturday/Sunday weekend days.' },
      { question: 'Can I restore earlier duration queries?', answer: 'Click Save to History on any result and click rows anytime to repopulate Start, End, and Timezone.' },
    ],
  },
  'batch-timestamp-converter': {
    howToSteps: [
      { name: 'Paste Lines or Import Log File', text: 'Paste up to 1,000 lines mixing Unix epochs and ISO date strings or import a .txt/.csv file.' },
      { name: 'Pick Target Timezone & Format', text: 'Choose UTC, Local browser zone, or major city zones alongside ISO 8601 vs Human formatting.' },
      { name: 'Download CSV or JSON Batch Report', text: 'Export clean structured rows with detected unit labels and clear line-by-line error reporting.' },
    ],
    faq: [
      { question: 'Can Batch Timestamp Converter mix seconds, milliseconds, microseconds, and nanoseconds?', answer: 'Yes, each line auto-detects precision independently by digit magnitude alongside ISO-8601 date strings.' },
      { question: 'How many timestamps can be converted in one batch?', answer: 'Up to 1,000 lines convert instantaneously in memory with truncation warnings if exceeded.' },
      { question: 'What export formats are available?', answer: 'Copy tab-separated rows or download full CSV and JSON files via one click.' },
    ],
  },
  'hijri-gregorian-converter': {
    howToSteps: [
      { name: 'Choose Conversion Direction & Method', text: 'Switch Gregorian to Hijri or Hijri to Gregorian, selecting Umm al-Qura or Tabular Islamic calculation.' },
      { name: 'Apply Optional Moon Sighting Offset', text: 'Adjust by -2 to +2 days to match regional crescent announcements or use Holiday quick presets.' },
      { name: 'Inspect Day-of-Week & Copy', text: 'View formatted Arabic month names, Gregorian equivalents, and weekday names.' },
    ],
    faq: [
      { question: 'What is the difference between Umm al-Qura and Tabular Islamic calendars?', answer: 'Umm al-Qura is the official Saudi civil lunar standard supported by browser Intl APIs, while Tabular is a fixed arithmetic civil cycle.' },
      { question: 'Why might actual Eid dates differ by 1 day from calculated dates?', answer: 'Because traditional lunar months begin with local evening crescent visibility; use the Moon Sighting Adjustment dropdown to shift ±1–2 days.' },
      { question: 'What happens if I select a Gregorian year before 622 CE?', answer: 'Dates prior to 16 July 622 CE show a clear pre-epoch validation message.' },
    ],
  },
  'leap-year-checker': {
    howToSteps: [
      { name: 'Enter a Year or Range of Years', text: 'Switch between Single Year Check (1–9999) and Year Range Search.' },
      { name: 'Inspect 4 / 100 / 400 Divisibility Logic', text: 'Review why 2000 is a leap year while century years like 1900 and 2100 are common 365-day years.' },
      { name: 'View Accurate 12-Month Grid or Export Range', text: 'Check exact month lengths (29d Feb, 30d Apr/Jun/Sep/Nov, 31d others) or download CSV/JSON.' },
    ],
    faq: [
      { question: 'Why isn’t the year 2100 a leap year even though it divides cleanly by 4?', answer: 'Gregorian rules skip century years divisible by 100 unless also divisible by 400 — 2100 ÷ 400 leaves a remainder of 100.' },
      { question: 'Did years before 1582 use Gregorian leap year rules?', answer: 'Prior to 1582 CE, the Julian calendar added a leap day every 4 years without the 100/400 century exception; an informational note flags pre-1582 years.' },
      { question: 'Can I export every leap year between two centuries?', answer: 'Yes. Switch to Year Range Check to list and download CSV or JSON arrays.' },
    ],
  },
  'timecard-calculator': {
    howToSteps: [
      { name: 'Configure Workweek, Hourly Rate & Currency', text: 'Select Standard Mon–Fri, Middle East Sun–Thu, 6-Day, or 7-Day weeks alongside pay rate.' },
      { name: 'Log Shifts, Breaks & Overnight Hours', text: 'Enter daily In/Out/Break minutes, enable Overnight Shifts for late shifts, or Copy First Day to All.' },
      { name: 'Enable Overtime Rules & Export CSV', text: 'Set daily/weekly OT thresholds and multiplier (e.g. 1.5x) and export or print weekly summaries.' },
    ],
    faq: [
      { question: 'Can Timecard Calculator handle night shifts like 22:00 to 06:00?', answer: 'Yes. With Overnight Shifts enabled, clock-out times earlier than clock-in roll cleanly across midnight (+24h).' },
      { question: 'Are entered shifts preserved if I refresh the browser?', answer: 'Yes, daily entries autosave cleanly to localStorage.' },
      { question: 'What happens if break minutes exceed shift length?', answer: 'The row highlights an explicit validation error instead of silently producing negative hours.' },
    ],
  },
  'unix-timestamp-converter': {
    howToSteps: [
      { name: 'Paste Numeric Epoch or Click Use Current', text: 'Enter seconds, milliseconds, microseconds, or nanoseconds with auto-precision detection.' },
      { name: 'Search & Pick Any IANA Timezone', text: 'Filter full global IANA timezones plus UTC and Local Browser without truncated dropdowns.' },
      { name: 'Convert Bi-Directionally & Copy', text: 'Inspect relative time ("in 2 days" / "3 hr ago") or convert local calendar dates back into Unix epochs.' },
    ],
    faq: [
      { question: 'Does selecting Local (Browser) timezone work cleanly without UTC errors?', answer: 'Yes. Local mode formats cleanly in your system timezone alongside ISO, Human, and UTC views.' },
      { question: 'Can Unix Timestamp Converter decode microsecond and nanosecond database timestamps?', answer: 'Yes. 16-digit µs and 19-digit ns integers are detected automatically or manually selected.' },
      { question: 'Are all IANA cities searchable in the timezone picker?', answer: 'Yes, use Filter Timezone to narrow all browser Intl timezones instantly.' },
    ],
  },
};
