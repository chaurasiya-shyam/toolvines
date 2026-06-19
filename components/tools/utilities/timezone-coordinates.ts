/**
 * Timezone Coordinates Database and Helper functions
 * Maps 200+ major IANA timezone names/cities to [Latitude, Longitude]
 */

export const TIMEZONE_COORDINATES: Record<string, [number, number]> = {
  // ─── Americas ───
  'America/New_York': [40.7128, -74.0060],
  'America/Los_Angeles': [34.0522, -118.2437],
  'America/Chicago': [41.8781, -87.6298],
  'America/Denver': [39.7392, -104.9903],
  'America/Phoenix': [33.4484, -112.0740],
  'America/Anchorage': [61.2181, -149.9003],
  'America/Honolulu': [21.3069, -157.8583],
  'America/Toronto': [43.6532, -79.3832],
  'America/Vancouver': [49.2827, -123.1207],
  'America/Montreal': [45.5017, -73.5673],
  'America/Winnipeg': [49.8951, -97.1384],
  'America/Halifax': [44.6488, -63.5752],
  'America/Edmonton': [53.5461, -113.4937],
  'America/St_Johns': [47.5615, -52.7127],
  'America/Mexico_City': [19.4326, -99.1332],
  'America/Monterrey': [25.6866, -100.3161],
  'America/Guadalajara': [20.6597, -103.3496],
  'America/Bogota': [4.7110, -74.0721],
  'America/Lima': [-12.0464, -77.0428],
  'America/Santiago': [-33.4489, -70.6693],
  'America/Sao_Paulo': [-23.5505, -46.6333],
  'America/Buenos_Aires': [-34.6037, -58.3816],
  'America/Argentina/Buenos_Aires': [-34.6037, -58.3816],
  'America/Caracas': [10.4806, -66.9036],
  'America/La_Paz': [-16.5000, -68.1500],
  'America/Montevideo': [-34.9011, -56.1645],
  'America/Asuncion': [-25.2867, -57.6470],
  'America/Guayaquil': [-2.1710, -79.9224],
  'America/Panama': [8.9943, -79.5188],
  'America/Costa_Rica': [9.9281, -84.0907],
  'America/Guatemala': [14.6349, -90.5069],
  'America/Managua': [12.1328, -86.2504],
  'America/Tegucigalpa': [14.0818, -87.2068],
  'America/El_Salvador': [13.6929, -89.2182],
  'America/Belize': [17.2514, -88.7590],
  'America/Havana': [23.1136, -82.3666],
  'America/Santo_Domingo': [18.4861, -69.9312],
  'America/Port-au-Prince': [18.5944, -72.3074],
  'America/Jamaica': [17.9714, -76.7936],
  'America/Nassau': [25.0343, -77.3963],
  'America/Port_of_Spain': [10.6918, -61.2225],
  'America/Paramaribo': [5.8520, -55.2038],
  'America/Cayenne': [4.9372, -52.3260],
  'America/Manaus': [-3.1190, -60.0217],
  'America/Fortaleza': [-3.7172, -38.5433],
  'America/Recife': [-8.0539, -34.8811],
  'America/Belem': [-1.4558, -48.5044],
  'America/Cuiaba': [-15.5961, -56.0967],
  'America/Campo_Grande': [-20.4686, -54.6295],
  'America/Porto_Velho': [-8.7612, -63.9039],
  'America/Noronha': [-3.8479, -32.4281],
  'America/Indiana/Indianapolis': [39.7684, -86.1581],
  'America/Detroit': [42.3314, -83.0458],
  'America/Kentucky/Louisville': [38.2527, -85.7585],
  'America/New_Orleans': [29.9511, -90.0715],
  'America/Boise': [43.6150, -116.2023],
  'America/Juneau': [58.3005, -134.4197],
  'Pacific/Honolulu': [21.3069, -157.8583],

  // ─── Europe ───
  'Europe/London': [51.5074, -0.1278],
  'Europe/Paris': [48.8566, 2.3522],
  'Europe/Berlin': [52.5200, 13.4050],
  'Europe/Madrid': [40.4168, -3.7037],
  'Europe/Rome': [41.9028, 12.4964],
  'Europe/Amsterdam': [52.3676, 4.9041],
  'Europe/Brussels': [50.8503, 4.3517],
  'Europe/Vienna': [48.2082, 16.3738],
  'Europe/Zurich': [47.3769, 8.5417],
  'Europe/Stockholm': [59.3293, 18.0686],
  'Europe/Oslo': [59.9139, 10.7522],
  'Europe/Copenhagen': [55.6761, 12.5683],
  'Europe/Helsinki': [60.1699, 24.9384],
  'Europe/Warsaw': [52.2297, 21.0122],
  'Europe/Prague': [50.0755, 14.4378],
  'Europe/Budapest': [47.4979, 19.0402],
  'Europe/Bucharest': [44.4268, 26.1025],
  'Europe/Athens': [37.9838, 23.7275],
  'Europe/Sofia': [42.6977, 23.3219],
  'Europe/Belgrade': [44.8176, 20.4633],
  'Europe/Zagreb': [45.8150, 15.9819],
  'Europe/Ljubljana': [46.0569, 14.5058],
  'Europe/Bratislava': [48.1486, 17.1077],
  'Europe/Vilnius': [54.6872, 25.2797],
  'Europe/Riga': [56.9460, 24.1059],
  'Europe/Tallinn': [59.4370, 24.7536],
  'Europe/Minsk': [53.9045, 27.5615],
  'Europe/Kiev': [50.4501, 30.5234],
  'Europe/Kyiv': [50.4501, 30.5234],
  'Europe/Moscow': [55.7558, 37.6173],
  'Europe/Istanbul': [41.0082, 28.9784],
  'Europe/Dublin': [53.3498, -6.2603],
  'Europe/Lisbon': [38.7169, -9.1395],
  'Europe/Luxembourg': [49.6117, 6.1319],
  'Europe/Reykjavik': [64.1355, -21.8954],
  'Atlantic/Reykjavik': [64.1466, -21.9426],
  'Europe/Valletta': [35.8997, 14.5147],
  'Europe/Nicosia': [35.1856, 33.3823],
  'Europe/Podgorica': [42.4304, 19.2594],
  'Europe/Sarajevo': [43.8563, 18.4131],
  'Europe/Skopje': [41.9981, 21.4254],
  'Europe/Tiraspol': [46.8567, 29.6006],
  'Europe/Chisinau': [47.0105, 28.8638],
  'Europe/Simferopol': [44.9521, 34.1024],
  'Europe/Kaliningrad': [54.7065, 20.5110],
  'Europe/Ulyanovsk': [54.3170, 48.4021],
  'Europe/Samara': [53.1959, 50.1501],

  // ─── Asia ───
  'Asia/Dubai': [25.2048, 55.2708],
  'Asia/Kolkata': [22.5726, 88.3639],
  'Asia/Tokyo': [35.6762, 139.6503],
  'Asia/Shanghai': [31.2304, 121.4737],
  'Asia/Singapore': [1.3521, 103.8198],
  'Asia/Hong_Kong': [22.3193, 114.1694],
  'Asia/Seoul': [37.5665, 126.9780],
  'Asia/Bangkok': [13.7563, 100.5018],
  'Asia/Taipei': [25.0330, 121.5654],
  'Asia/Kuala_Lumpur': [3.1390, 101.6869],
  'Asia/Jakarta': [-6.2088, 106.8456],
  'Asia/Manila': [14.5995, 120.9842],
  'Asia/Karachi': [24.8607, 67.0011],
  'Asia/Dhaka': [23.8103, 90.4125],
  'Asia/Colombo': [6.9271, 79.8612],
  'Asia/Kathmandu': [27.7172, 85.3240],
  'Asia/Rangoon': [16.8661, 96.1951],
  'Asia/Yangon': [16.8661, 96.1951],
  'Asia/Kabul': [34.5553, 69.2075],
  'Asia/Tehran': [35.6892, 51.3890],
  'Asia/Baghdad': [33.3128, 44.3615],
  'Asia/Riyadh': [24.7136, 46.6753],
  'Asia/Kuwait': [29.3759, 47.9774],
  'Asia/Bahrain': [26.2235, 50.5876],
  'Asia/Qatar': [25.2854, 51.5310],
  'Asia/Muscat': [23.5880, 58.3829],
  'Asia/Jerusalem': [31.7683, 35.2137],
  'Asia/Beirut': [33.8938, 35.5018],
  'Asia/Amman': [31.9454, 35.9284],
  'Asia/Damascus': [33.5138, 36.2765],
  'Asia/Nicosia': [35.1856, 33.3823],
  'Asia/Baku': [40.4093, 49.8671],
  'Asia/Tbilisi': [41.6938, 44.8015],
  'Asia/Yerevan': [40.1872, 44.5152],
  'Asia/Tashkent': [41.2995, 69.2401],
  'Asia/Almaty': [43.2220, 76.8512],
  'Asia/Ashgabat': [37.9601, 58.3261],
  'Asia/Dushanbe': [38.5598, 68.7870],
  'Asia/Bishkek': [42.8746, 74.5698],
  'Asia/Yekaterinburg': [56.8389, 60.6057],
  'Asia/Omsk': [54.9884, 73.3242],
  'Asia/Novosibirsk': [54.9833, 82.8964],
  'Asia/Krasnoyarsk': [56.0153, 92.8932],
  'Asia/Irkutsk': [52.2978, 104.2964],
  'Asia/Vladivostok': [43.1198, 131.8869],
  'Asia/Yakutsk': [62.0272, 129.7326],
  'Asia/Sakhalin': [50.6867, 142.7502],
  'Asia/Magadan': [59.5613, 150.8079],
  'Asia/Ho_Chi_Minh': [10.8231, 106.6297],
  'Asia/Phnom_Penh': [11.5564, 104.9282],
  'Asia/Vientiane': [17.9757, 102.6331],
  'Asia/Ulaanbaatar': [47.8864, 106.9057],
  'Asia/Pyongyang': [39.0194, 125.7381],
  'Asia/Macau': [22.1987, 113.5439],
  'Asia/Makassar': [-5.1477, 119.4327],
  'Asia/Pontianak': [0.0263, 109.3425],
  'Asia/Jayapura': [-2.5337, 140.7181],
  'Asia/Dili': [-8.5569, 125.5787],
  'Asia/Brunei': [4.9404, 114.9480],

  // ─── Africa ───
  'Africa/Cairo': [30.0444, 31.2357],
  'Africa/Johannesburg': [-26.2041, 28.0473],
  'Africa/Lagos': [6.5244, 3.3792],
  'Africa/Nairobi': [-1.2921, 36.8219],
  'Africa/Casablanca': [33.5731, -7.5898],
  'Africa/Algiers': [36.7372, 3.0865],
  'Africa/Tunis': [36.8190, 10.1658],
  'Africa/Tripoli': [32.9025, 13.1807],
  'Africa/Khartoum': [15.5007, 32.5599],
  'Africa/Addis_Ababa': [9.0320, 38.7469],
  'Africa/Dar_es_Salaam': [-6.7924, 39.2083],
  'Africa/Lusaka': [-15.3875, 28.3228],
  'Africa/Harare': [-17.8252, 31.0335],
  'Africa/Maputo': [-25.9655, 32.5832],
  'Africa/Antananarivo': [-18.9137, 47.5361],
  'Africa/Abidjan': [5.3600, -4.0083],
  'Africa/Accra': [5.6037, -0.1870],
  'Africa/Dakar': [14.7167, -17.4677],
  'Africa/Bamako': [12.6392, -8.0029],
  'Africa/Conakry': [9.6412, -13.5784],
  'Africa/Freetown': [8.4897, -13.2344],
  'Africa/Monrovia': [6.3006, -10.7969],
  'Africa/Ouagadougou': [12.3715, -1.5197],
  'Africa/Niamey': [13.5137, 2.1098],
  'Africa/N_Djamena': [12.1048, 15.0445],
  'Africa/Kigali': [-1.9441, 30.0619],
  'Africa/Bujumbura': [-3.3822, 29.3644],
  'Africa/Kampala': [0.3476, 32.5825],
  'Africa/Juba': [4.8594, 31.5713],
  'Africa/Mogadishu': [2.0469, 45.3182],
  'Africa/Djibouti': [11.5893, 43.1450],
  'Africa/Asmara': [15.3229, 38.9251],
  'Africa/Mbabane': [-26.3186, 31.1410],
  'Africa/Maseru': [-29.3167, 27.4833],
  'Africa/Gaborone': [-24.6545, 25.9086],
  'Africa/Windhoek': [-22.5597, 17.0832],
  'Africa/Luanda': [-8.8390, 13.2894],
  'Africa/Kinshasa': [-4.3217, 15.3222],
  'Africa/Brazzaville': [-4.2634, 15.2429],
  'Africa/Libreville': [0.3901, 9.4544],
  'Africa/Malabo': [3.7500, 8.7833],
  'Africa/Douala': [4.0511, 9.7679],
  'Africa/Bangui': [4.3612, 18.5550],
  'Africa/Porto-Novo': [6.3654, 2.4183],
  'Africa/Lome': [6.1375, 1.2123],
  'Africa/Ndjamena': [12.1048, 15.0445],

  // ─── Australia & Pacific ───
  'Australia/Sydney': [-33.8688, 151.2093],
  'Australia/Melbourne': [-37.8136, 144.9631],
  'Australia/Brisbane': [-27.4698, 153.0251],
  'Australia/Perth': [-31.9505, 115.8605],
  'Australia/Adelaide': [-34.9285, 138.6007],
  'Australia/Darwin': [-12.4634, 130.8456],
  'Australia/Hobart': [-42.8826, 147.3257],
  'Australia/Lord_Howe': [-31.5534, 159.0820],
  'Pacific/Auckland': [-36.8485, 174.7633],
  'Pacific/Fiji': [-18.1248, 178.4501],
  'Pacific/Guam': [13.4443, 144.7937],
  'Pacific/Port_Moresby': [-9.4438, 147.1803],
  'Pacific/Guadalcanal': [-9.4280, 160.1550],
  'Pacific/Efate': [-17.7333, 168.3167],
  'Pacific/Noumea': [-22.2758, 166.4580],
  'Pacific/Tongatapu': [-21.1394, -175.2042],
  'Pacific/Apia': [-13.8314, -171.7645],
  'Pacific/Tahiti': [-17.5334, -149.5667],
  'Pacific/Pago_Pago': [-14.2767, -170.7020],
  'Pacific/Rarotonga': [-21.2075, -159.7750],
  'Pacific/Gambier': [-23.1328, -134.9686],
  'Pacific/Marquesas': [-9.0625, -139.5126],
  'Pacific/Chatham': [-43.9553, -176.5580],

  // ─── Atlantic & Caribbean ───
  'Atlantic/Azores': [37.7412, -25.6756],
  'Atlantic/Cape_Verde': [14.9330, -23.5133],
  'Atlantic/South_Georgia': [-54.2814, -36.5073],

  // ─── Global / Other ───
  'UTC': [0, 0],
  'GMT': [0, 0],
};

// City name → timezone map for natural language search
export const CITY_SEARCH_MAP: Record<string, string> = {
  // Americas
  'New York': 'America/New_York',
  'Los Angeles': 'America/Los_Angeles',
  'Chicago': 'America/Chicago',
  'Denver': 'America/Denver',
  'Phoenix': 'America/Phoenix',
  'Houston': 'America/Chicago',
  'Dallas': 'America/Chicago',
  'Atlanta': 'America/New_York',
  'Boston': 'America/New_York',
  'Miami': 'America/New_York',
  'Seattle': 'America/Los_Angeles',
  'Las Vegas': 'America/Los_Angeles',
  'San Francisco': 'America/Los_Angeles',
  'Washington DC': 'America/New_York',
  'Philadelphia': 'America/New_York',
  'Detroit': 'America/Detroit',
  'Minneapolis': 'America/Chicago',
  'Portland': 'America/Los_Angeles',
  'Nashville': 'America/Chicago',
  'Kansas City': 'America/Chicago',
  'Salt Lake City': 'America/Denver',
  'Anchorage': 'America/Anchorage',
  'Honolulu': 'Pacific/Honolulu',
  'Toronto': 'America/Toronto',
  'Vancouver': 'America/Vancouver',
  'Montreal': 'America/Montreal',
  'Calgary': 'America/Edmonton',
  'Edmonton': 'America/Edmonton',
  'Ottawa': 'America/Toronto',
  'Winnipeg': 'America/Winnipeg',
  'Halifax': 'America/Halifax',
  'Mexico City': 'America/Mexico_City',
  'Bogota': 'America/Bogota',
  'Lima': 'America/Lima',
  'Santiago': 'America/Santiago',
  'Sao Paulo': 'America/Sao_Paulo',
  'São Paulo': 'America/Sao_Paulo',
  'Rio de Janeiro': 'America/Sao_Paulo',
  'Buenos Aires': 'America/Argentina/Buenos_Aires',
  'Caracas': 'America/Caracas',
  'La Paz': 'America/La_Paz',
  'Montevideo': 'America/Montevideo',
  'Asuncion': 'America/Asuncion',
  'Quito': 'America/Guayaquil',
  'Guayaquil': 'America/Guayaquil',
  'Panama City': 'America/Panama',
  'San Jose': 'America/Costa_Rica',
  'Guatemala City': 'America/Guatemala',
  'Managua': 'America/Managua',
  'Tegucigalpa': 'America/Tegucigalpa',
  'San Salvador': 'America/El_Salvador',
  'Belmopan': 'America/Belize',
  'Havana': 'America/Havana',
  'Santo Domingo': 'America/Santo_Domingo',
  'Port-au-Prince': 'America/Port-au-Prince',
  'Kingston': 'America/Jamaica',
  'Nassau': 'America/Nassau',
  'Port of Spain': 'America/Port_of_Spain',

  // Europe
  'London': 'Europe/London',
  'Paris': 'Europe/Paris',
  'Berlin': 'Europe/Berlin',
  'Madrid': 'Europe/Madrid',
  'Rome': 'Europe/Rome',
  'Amsterdam': 'Europe/Amsterdam',
  'Brussels': 'Europe/Brussels',
  'Vienna': 'Europe/Vienna',
  'Zurich': 'Europe/Zurich',
  'Geneva': 'Europe/Zurich',
  'Stockholm': 'Europe/Stockholm',
  'Oslo': 'Europe/Oslo',
  'Copenhagen': 'Europe/Copenhagen',
  'Helsinki': 'Europe/Helsinki',
  'Warsaw': 'Europe/Warsaw',
  'Prague': 'Europe/Prague',
  'Budapest': 'Europe/Budapest',
  'Bucharest': 'Europe/Bucharest',
  'Athens': 'Europe/Athens',
  'Sofia': 'Europe/Sofia',
  'Belgrade': 'Europe/Belgrade',
  'Zagreb': 'Europe/Zagreb',
  'Vilnius': 'Europe/Vilnius',
  'Riga': 'Europe/Riga',
  'Tallinn': 'Europe/Tallinn',
  'Minsk': 'Europe/Minsk',
  'Kyiv': 'Europe/Kyiv',
  'Kiev': 'Europe/Kyiv',
  'Moscow': 'Europe/Moscow',
  'Istanbul': 'Europe/Istanbul',
  'Dublin': 'Europe/Dublin',
  'Lisbon': 'Europe/Lisbon',
  'Luxembourg': 'Europe/Luxembourg',
  'Reykjavik': 'Atlantic/Reykjavik',
  'Valletta': 'Europe/Valletta',
  'Nicosia': 'Europe/Nicosia',
  'Sarajevo': 'Europe/Sarajevo',
  'Skopje': 'Europe/Skopje',
  'Chisinau': 'Europe/Chisinau',
  'Podgorica': 'Europe/Podgorica',
  'Barcelona': 'Europe/Madrid',
  'Milan': 'Europe/Rome',
  'Munich': 'Europe/Berlin',
  'Frankfurt': 'Europe/Berlin',
  'Cologne': 'Europe/Berlin',
  'Hamburg': 'Europe/Berlin',
  'Lyon': 'Europe/Paris',
  'Marseille': 'Europe/Paris',

  // Asia
  'Dubai': 'Asia/Dubai',
  'Abu Dhabi': 'Asia/Dubai',
  'Mumbai': 'Asia/Kolkata',
  'Delhi': 'Asia/Kolkata',
  'New Delhi': 'Asia/Kolkata',
  'Kolkata': 'Asia/Kolkata',
  'Chennai': 'Asia/Kolkata',
  'Bangalore': 'Asia/Kolkata',
  'Hyderabad': 'Asia/Kolkata',
  'Ahmedabad': 'Asia/Kolkata',
  'Pune': 'Asia/Kolkata',
  'Tokyo': 'Asia/Tokyo',
  'Osaka': 'Asia/Tokyo',
  'Shanghai': 'Asia/Shanghai',
  'Beijing': 'Asia/Shanghai',
  'Shenzhen': 'Asia/Shanghai',
  'Guangzhou': 'Asia/Shanghai',
  'Chongqing': 'Asia/Shanghai',
  'Singapore': 'Asia/Singapore',
  'Hong Kong': 'Asia/Hong_Kong',
  'Seoul': 'Asia/Seoul',
  'Bangkok': 'Asia/Bangkok',
  'Taipei': 'Asia/Taipei',
  'Kuala Lumpur': 'Asia/Kuala_Lumpur',
  'Jakarta': 'Asia/Jakarta',
  'Manila': 'Asia/Manila',
  'Karachi': 'Asia/Karachi',
  'Lahore': 'Asia/Karachi',
  'Islamabad': 'Asia/Karachi',
  'Dhaka': 'Asia/Dhaka',
  'Colombo': 'Asia/Colombo',
  'Kathmandu': 'Asia/Kathmandu',
  'Yangon': 'Asia/Yangon',
  'Rangoon': 'Asia/Yangon',
  'Kabul': 'Asia/Kabul',
  'Tehran': 'Asia/Tehran',
  'Baghdad': 'Asia/Baghdad',
  'Riyadh': 'Asia/Riyadh',
  'Jeddah': 'Asia/Riyadh',
  'Mecca': 'Asia/Riyadh',
  'Kuwait City': 'Asia/Kuwait',
  'Manama': 'Asia/Bahrain',
  'Doha': 'Asia/Qatar',
  'Muscat': 'Asia/Muscat',
  'Jerusalem': 'Asia/Jerusalem',
  'Tel Aviv': 'Asia/Jerusalem',
  'Beirut': 'Asia/Beirut',
  'Amman': 'Asia/Amman',
  'Damascus': 'Asia/Damascus',
  'Baku': 'Asia/Baku',
  'Tbilisi': 'Asia/Tbilisi',
  'Yerevan': 'Asia/Yerevan',
  'Tashkent': 'Asia/Tashkent',
  'Almaty': 'Asia/Almaty',
  'Ashgabat': 'Asia/Ashgabat',
  'Dushanbe': 'Asia/Dushanbe',
  'Bishkek': 'Asia/Bishkek',
  'Ho Chi Minh City': 'Asia/Ho_Chi_Minh',
  'Hanoi': 'Asia/Bangkok',
  'Phnom Penh': 'Asia/Phnom_Penh',
  'Vientiane': 'Asia/Vientiane',
  'Ulaanbaatar': 'Asia/Ulaanbaatar',
  'Pyongyang': 'Asia/Pyongyang',
  'Macau': 'Asia/Macau',
  'Novosibirsk': 'Asia/Novosibirsk',
  'Vladivostok': 'Asia/Vladivostok',
  'Yekaterinburg': 'Asia/Yekaterinburg',

  // Africa
  'Cairo': 'Africa/Cairo',
  'Johannesburg': 'Africa/Johannesburg',
  'Cape Town': 'Africa/Johannesburg',
  'Lagos': 'Africa/Lagos',
  'Nairobi': 'Africa/Nairobi',
  'Casablanca': 'Africa/Casablanca',
  'Algiers': 'Africa/Algiers',
  'Tunis': 'Africa/Tunis',
  'Tripoli': 'Africa/Tripoli',
  'Khartoum': 'Africa/Khartoum',
  'Addis Ababa': 'Africa/Addis_Ababa',
  'Dar es Salaam': 'Africa/Dar_es_Salaam',
  'Lusaka': 'Africa/Lusaka',
  'Harare': 'Africa/Harare',
  'Maputo': 'Africa/Maputo',
  'Antananarivo': 'Africa/Antananarivo',
  'Abidjan': 'Africa/Abidjan',
  'Accra': 'Africa/Accra',
  'Dakar': 'Africa/Dakar',
  'Bamako': 'Africa/Bamako',
  'Conakry': 'Africa/Conakry',
  'Freetown': 'Africa/Freetown',
  'Monrovia': 'Africa/Monrovia',
  'Kigali': 'Africa/Kigali',
  'Kampala': 'Africa/Kampala',
  'Juba': 'Africa/Juba',
  'Mogadishu': 'Africa/Mogadishu',
  'Windhoek': 'Africa/Windhoek',
  'Luanda': 'Africa/Luanda',
  'Kinshasa': 'Africa/Kinshasa',
  'Brazzaville': 'Africa/Brazzaville',
  'Libreville': 'Africa/Libreville',
  'Douala': 'Africa/Douala',
  'Bangui': 'Africa/Bangui',
  'Gaborone': 'Africa/Gaborone',

  // Australia & Pacific
  'Sydney': 'Australia/Sydney',
  'Melbourne': 'Australia/Melbourne',
  'Brisbane': 'Australia/Brisbane',
  'Perth': 'Australia/Perth',
  'Adelaide': 'Australia/Adelaide',
  'Darwin': 'Australia/Darwin',
  'Hobart': 'Australia/Hobart',
  'Auckland': 'Pacific/Auckland',
  'Wellington': 'Pacific/Auckland',
  'Suva': 'Pacific/Fiji',
  'Guam': 'Pacific/Guam',
  'Port Moresby': 'Pacific/Port_Moresby',
  'Noumea': 'Pacific/Noumea',
  'Apia': 'Pacific/Apia',
  'Papeete': 'Pacific/Tahiti',

  // Global
  'UTC': 'UTC',
  'GMT': 'GMT',
};

// Build a simplified city-only mapping for faster fallbacks
const CITY_COORDINATES: Record<string, [number, number]> = {};
Object.entries(TIMEZONE_COORDINATES).forEach(([key, coords]) => {
  const city = key.split('/').pop();
  if (city) {
    CITY_COORDINATES[city.toLowerCase().replace(/_/g, ' ')] = coords;
  }
});

function getOffsetMinutes(tz: string, date: Date): number {
  try {
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      hour12: false,
    });
    const parts = formatter.formatToParts(date);
    const getVal = (type: string) => parseInt(parts.find((p) => p.type === type)?.value || '0', 10);
    const year = getVal('year');
    const month = getVal('month');
    const day = getVal('day');
    let hour = getVal('hour');
    const minute = getVal('minute');
    if (hour === 24) hour = 0;

    const localUtc = Date.UTC(year, month - 1, day, hour, minute);
    const actualUtc = Date.UTC(
      date.getUTCFullYear(),
      date.getUTCMonth(),
      date.getUTCDate(),
      date.getUTCHours(),
      date.getUTCMinutes()
    );
    return Math.round((localUtc - actualUtc) / 60000);
  } catch {
    return 0;
  }
}

/**
 * Resolves a [Latitude, Longitude] coordinate for any IANA timezone string.
 * Uses exact database matching, partial city-name matching, and intelligent UTC offset estimation.
 */
export function getCoordinatesForTimezone(tz: string, date: Date = new Date()): [number, number] {
  // 1. Check exact timezone ID match
  if (TIMEZONE_COORDINATES[tz]) {
    return TIMEZONE_COORDINATES[tz];
  }

  // 2. Check city-only match
  const parts = tz.split('/');
  const cityPart = parts[parts.length - 1]?.toLowerCase().replace(/_/g, ' ') || '';
  if (CITY_COORDINATES[cityPart]) {
    return CITY_COORDINATES[cityPart];
  }

  // 3. Fallback based on timezone offset & geographical continent hints
  const offsetMin = getOffsetMinutes(tz, date);
  const offsetHrs = offsetMin / 60;

  // Approximate longitude: 1 hour offset corresponds to 15 degrees longitude
  let lon = offsetHrs * 15;
  if (lon > 180) lon = 180;
  if (lon < -180) lon = -180;

  // Approximate latitude based on continent names
  let lat = 15.0; // Equator-ish default
  const region = parts[0]?.toLowerCase() || '';

  if (region === 'europe') {
    lat = 48.0;
  } else if (region === 'america') {
    // Determine North or South America based on offset
    lat = lon < -50 ? 38.0 : -15.0;
  } else if (region === 'asia') {
    lat = 30.0;
  } else if (region === 'africa') {
    lat = 0.0;
  } else if (region === 'australia') {
    lat = -25.0;
  } else if (region === 'pacific') {
    lat = -10.0;
  } else if (region === 'atlantic') {
    lat = 30.0;
  } else if (region === 'antarctica') {
    lat = -75.0;
  }

  return [lat, lon];
}
