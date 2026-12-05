import { addDays, buildItinerary, departures, iso } from '../../src/lib/utils';

const D = (id, name, country, category, perDay, best, rating, desc, attractions, activities, tips) => ({
  id, name, country, category, perDay, best, rating, desc, attractions, activities, tips, domestic: country === 'India',
});

export const DESTINATIONS = [
  D('goa', 'Goa', 'India', 'Beach', 4500, 'Nov–Feb', 4.7, 'Sun-soaked beaches, Portuguese-era lanes and a legendary food and music scene.', ['Baga & Anjuna Beaches', 'Fort Aguada', 'Old Goa Churches'], ['Water sports', 'Spice plantation tour', 'Sunset cruise on the Mandovi'], ['Book beach shacks early in December', 'Rent a scooter for flexible travel']),
  D('jaipur', 'Jaipur', 'India', 'Heritage', 4000, 'Oct–Mar', 4.6, 'The Pink City of forts, palaces and bustling bazaars.', ['Amber Fort', 'City Palace', 'Hawa Mahal'], ['Fort light show', 'Block-printing workshop', 'Bazaar food crawl'], ['Start fort visits early to beat the heat', 'Bargain politely in Johari Bazaar']),
  D('manali', 'Manali', 'India', 'Adventure', 3800, 'Mar–Jun, Dec–Feb', 4.5, 'Himalayan valley town for snow, treks and café culture.', ['Solang Valley', 'Hadimba Temple', 'Old Manali'], ['Paragliding', 'Snow activities', 'River rafting'], ['Carry warm layers all year', 'Check current permit rules for high passes']),
  D('kerala', 'Kerala Backwaters', 'India', 'Nature', 5200, 'Sep–Mar', 4.8, 'Palm-fringed canals, houseboats and misty tea hills.', ['Alleppey Backwaters', 'Munnar Tea Gardens', 'Kumarakom Bird Sanctuary'], ['Houseboat stay', 'Ayurvedic massage', 'Tea estate trek'], ['Choose a houseboat with an AC bedroom', 'Try a traditional sadya lunch']),
  D('rishikesh', 'Rishikesh', 'India', 'Adventure', 3000, 'Sep–Nov, Feb–May', 4.5, 'Yoga capital on the Ganga with white-water rafting.', ['Laxman Jhula', 'Triveni Ghat Aarti', 'Neelkanth Mahadev'], ['White-water rafting', 'Yoga & meditation class', 'Cliff jumping'], ['Rafting is closed in monsoon', 'Dress modestly near temples']),
  D('varanasi', 'Varanasi', 'India', 'Spiritual', 2800, 'Oct–Mar', 4.4, 'One of the oldest living cities, alive with rituals on the ghats.', ['Dashashwamedh Ghat', 'Kashi Vishwanath Temple', 'Sarnath'], ['Ganga Aarti', 'Sunrise boat ride', 'Banarasi food walk'], ['Carry small change for rituals', 'Wear comfortable footwear for narrow lanes']),
  D('ladakh', 'Leh–Ladakh', 'India', 'Adventure', 6000, 'Jun–Sep', 4.9, 'High-altitude desert, turquoise lakes and ancient monasteries.', ['Pangong Lake', 'Nubra Valley', 'Leh Palace'], ['Road trip through high passes', 'Monastery visits', 'Camel ride in Hunder'], ['Rest 2 days in Leh to acclimatise', 'Carry cash and offline maps']),
  D('udaipur', 'Udaipur', 'India', 'Romance', 5500, 'Oct–Mar', 4.7, 'City of Lakes with palaces mirrored in still water.', ['City Palace', 'Lake Pichola', 'Sajjangarh Monsoon Palace'], ['Sunset boat ride', 'Cooking class', 'Folk dance evening'], ['Book lake-view rooms in advance', 'Visit Saheliyon-ki-Bari in the morning']),
  D('andaman', 'Andaman Islands', 'India', 'Beach', 6500, 'Oct–May', 4.7, 'Clear water, coral reefs and quiet white-sand beaches.', ['Radhanagar Beach', 'Cellular Jail', 'Elephant Beach'], ['Scuba diving', 'Snorkelling', 'Glass-bottom boat ride'], ['Book ferries in advance', 'Carry some cash; ATMs are limited']),
  D('bali', 'Bali', 'Indonesia', 'Beach', 9000, 'Apr–Oct', 4.8, 'Island of temples, rice terraces and surf.', ['Ubud Monkey Forest', 'Tanah Lot', 'Tegallalang Rice Terraces'], ['Surf lesson', 'Temple tour', 'Spa & wellness day'], ['Carry small cash for temples', 'Hire a driver for day trips']),
  D('bangkok', 'Bangkok', 'Thailand', 'City', 7000, 'Nov–Feb', 4.5, 'Glittering temples, river life and street food at every corner.', ['Grand Palace', 'Wat Arun', 'Chatuchak Market'], ['Chao Phraya dinner cruise', 'Street food tour', 'Muay Thai show'], ['Use the BTS Skytrain to skip traffic', 'Cover shoulders and knees at temples']),
  D('dubai', 'Dubai', 'UAE', 'City', 14000, 'Nov–Mar', 4.6, 'Futuristic skyline, desert dunes and world-class shopping.', ['Burj Khalifa', 'Palm Jumeirah', 'Dubai Mall & Fountain'], ['Desert safari', 'Dhow cruise', 'Theme parks'], ['Summer is very hot; plan indoor days', 'Use the metro for easy city travel']),
  D('singapore', 'Singapore', 'Singapore', 'City', 13000, 'Feb–Apr', 4.7, 'Spotless, green and endlessly delicious.', ['Gardens by the Bay', 'Marina Bay Sands', 'Sentosa'], ['Night Safari', 'Hawker centre food trail', 'Universal Studios'], ['Get an EZ-Link card for transit', 'Carry a light umbrella']),
  D('paris', 'Paris', 'France', 'Romance', 20000, 'Apr–Jun, Sep–Oct', 4.7, 'Art, cafés and boulevards in the city of light.', ['Eiffel Tower', 'Louvre Museum', 'Montmartre'], ['Seine cruise', 'Patisserie class', 'Day trip to Versailles'], ['Pre-book museum slots', 'Learn a few French greetings']),
  D('santorini', 'Santorini', 'Greece', 'Romance', 22000, 'May–Oct', 4.8, 'Whitewashed cliffs and sunsets over the caldera.', ['Oia Sunset Point', 'Fira', 'Red Beach'], ['Caldera boat tour', 'Wine tasting', 'Sunset dinner'], ['Book sunset dinners early', 'Wear shoes with grip on stone steps']),
  D('kyoto', 'Kyoto', 'Japan', 'Culture', 18000, 'Mar–May, Oct–Nov', 4.9, 'Temples, tea houses and lantern-lit lanes.', ['Fushimi Inari Shrine', 'Kinkaku-ji', 'Arashiyama Bamboo Grove'], ['Tea ceremony', 'Kimono walk', 'Geisha district stroll'], ['Visit shrines at sunrise', 'Get an IC card for buses and trains']),
  D('maldives', 'Maldives', 'Maldives', 'Beach', 30000, 'Nov–Apr', 4.9, 'Overwater villas and house reefs in turquoise lagoons.', ['Male Atoll', 'Ari Atoll', 'Maafushi Local Island'], ['Snorkelling with reef fish', 'Sandbank picnic', 'Overwater villa dining'], ['Compare resort and local-island stays', 'Pack reef-safe sunscreen']),
  D('interlaken', 'Interlaken', 'Switzerland', 'Nature', 26000, 'Jun–Sep, Dec–Mar', 4.8, 'Alpine lakes and peaks between two glittering lakes.', ['Jungfraujoch', 'Lake Brienz', 'Harder Kulm'], ['Paragliding', 'Scenic train ride', 'Lake cruise'], ['Consider a Swiss Travel Pass', 'Check mountain weather before booking']),
  D('rome', 'Rome', 'Italy', 'Heritage', 19000, 'Apr–Jun, Sep–Oct', 4.6, 'Ancient ruins, piazzas and unforgettable pasta.', ['Colosseum', 'Vatican Museums', 'Trevi Fountain'], ['Pasta-making class', 'Vespa tour', 'Evening gelato walk'], ['Book Colosseum tickets online', 'Carry a refillable bottle for fountains']),
  D('istanbul', 'Istanbul', 'Turkey', 'Culture', 12000, 'Apr–May, Sep–Nov', 4.6, 'Where two continents meet over mosques, bazaars and the Bosphorus.', ['Hagia Sophia', 'Grand Bazaar', 'Bosphorus'], ['Bosphorus cruise', 'Turkish bath (hamam)', 'Cooking class'], ['Use the Istanbulkart for transit', 'Dress modestly in mosques']),
];

const P = (id, title, destId, days, price, types, org, seats, status = 'approved', baseRating = 4.5) => ({
  id, title, destId, days, price, types, organizerId: org, seats, status, baseRating,
  includes: ['Accommodation', 'Daily breakfast', 'Airport / station transfers', 'Guided sightseeing', 'All taxes'],
  excludes: ['Flights / train tickets', 'Lunch & dinner', 'Personal expenses', 'Travel insurance'],
});

export const PACKAGES = [
  P('p1', 'Goa Beach Escape', 'goa', 4, 18500, ['Beach', 'Weekend', 'Family'], 'u5', 14, 'approved', 4.6),
  P('p2', 'Royal Rajasthan Heritage Trail', 'jaipur', 5, 24999, ['Cultural', 'Family'], 'u6', 16, 'approved', 4.5),
  P('p3', 'Manali Snow Adventure', 'manali', 5, 21500, ['Adventure'], 'u2', 12, 'approved', 4.5),
  P('p4', 'Kerala Backwater Honeymoon', 'kerala', 6, 32000, ['Honeymoon', 'Family'], 'u5', 10, 'approved', 4.8),
  P('p5', 'Rishikesh Rafting & Yoga Weekend', 'rishikesh', 3, 9999, ['Adventure', 'Weekend'], 'u2', 20, 'approved', 4.4),
  P('p6', 'Spiritual Varanasi Weekend', 'varanasi', 3, 11500, ['Weekend', 'Cultural'], 'u6', 18, 'approved', 4.3),
  P('p7', 'Ladakh Road Trip', 'ladakh', 8, 48000, ['Adventure'], 'u2', 10, 'approved', 4.9),
  P('p8', 'Udaipur Lakeside Romance', 'udaipur', 4, 27500, ['Honeymoon'], 'u6', 8, 'approved', 4.7),
  P('p9', 'Andaman Island Retreat', 'andaman', 6, 38000, ['Beach', 'Honeymoon', 'Family'], 'u5', 12, 'approved', 4.7),
  P('p10', 'Bali Wellness & Beaches', 'bali', 6, 62000, ['Honeymoon', 'Beach'], 'u6', 12, 'approved', 4.8),
  P('p11', 'Bangkok & Pattaya Fun Break', 'bangkok', 5, 45000, ['Family'], 'u6', 16, 'approved', 4.4),
  P('p12', 'Dubai Family Holiday', 'dubai', 5, 72000, ['Family'], 'u6', 14, 'approved', 4.6),
  P('p13', 'Singapore Weekend Break', 'singapore', 3, 55000, ['Weekend', 'Family'], 'u6', 14, 'approved', 4.7),
  P('p14', 'Santorini Honeymoon', 'santorini', 7, 145000, ['Honeymoon'], 'u6', 8, 'approved', 4.8),
  P('p15', 'Swiss Alps Adventure', 'interlaken', 8, 185000, ['Adventure', 'Honeymoon'], 'u6', 8, 'approved', 4.8),
  P('p16', 'Maldives Overwater Luxury', 'maldives', 5, 210000, ['Honeymoon', 'Beach'], 'u6', 6, 'pending', 4.9),
];

const U = (id, name, email, role, status, city, phone, joined) => ({ id, name, email, role, status, city, phone, joined, bio: '' });

export function buildSeed() {
  const t = new Date();
  const past = (n) => iso(addDays(t, -n));
  const d = departures(6);
  const price = (pid, n) => Math.round(PACKAGES.find((p) => p.id === pid).price * n * 1.05);
  const B = (id, pid, uid, date, n, status, created) => ({
    id, ref: 'YTR-' + (240100 + Number(id.slice(1))), packageId: pid, userId: uid, travelDate: date, travellers: n,
    total: price(pid, n), status, payment: 'Demo payment (no money charged)', createdAt: created,
    lead: { name: '', email: '', phone: '' },
  });
  const users = [
    U('u1', 'Aarav Mehta', 'traveller@yatrika.demo', 'traveller', 'active', 'Delhi', '9876500001', past(200)),
    U('u2', 'Himalayan Trails Co.', 'organizer@yatrika.demo', 'organizer', 'active', 'Manali', '9876500002', past(300)),
    U('u3', 'Yatrika Admin', 'admin@yatrika.demo', 'admin', 'active', 'Gurugram', '9876500003', past(400)),
    U('u4', 'Diya Sharma', 'diya@yatrika.demo', 'traveller', 'active', 'Mumbai', '9876500004', past(150)),
    U('u5', 'Coastline Escapes', 'coastline@yatrika.demo', 'organizer', 'active', 'Panaji', '9876500005', past(280)),
    U('u6', 'Globetrotter Holidays', 'globe@yatrika.demo', 'organizer', 'active', 'Bengaluru', '9876500006', past(260)),
    U('u7', 'Rohan Iyer', 'rohan@yatrika.demo', 'traveller', 'active', 'Chennai', '9876500007', past(120)),
    U('u8', 'Wanderlust Tours', 'wanderlust@yatrika.demo', 'organizer', 'pending', 'Jaipur', '9876500008', past(10)),
    U('u9', 'Meera Nair', 'meera@yatrika.demo', 'traveller', 'active', 'Kochi', '9876500009', past(90)),
  ];
  const R = (id, packageId, userId, rating, comment, status, date) => ({ id, packageId, userId, rating, comment, status, date });
  const reviews = [
    R('r1', 'p1', 'u1', 5, 'Beautifully organised. Beach stay and the sunset cruise were highlights.', 'approved', past(50)),
    R('r2', 'p1', 'u4', 4, 'Great value for a long weekend. Pickup was a little late.', 'approved', past(70)),
    R('r3', 'p2', 'u9', 5, 'The fort guides were knowledgeable and the hotel was lovely.', 'approved', past(40)),
    R('r4', 'p3', 'u7', 4, 'Snow activities were fun. Pack more warm layers than you think!', 'approved', past(35)),
    R('r5', 'p4', 'u4', 5, 'The houseboat night was unforgettable.', 'approved', past(60)),
    R('r6', 'p5', 'u7', 4, 'Rafting was thrilling and the guides were safety-focused.', 'approved', past(25)),
    R('r7', 'p7', 'u1', 5, 'Best road trip of my life. Well paced for acclimatisation.', 'approved', past(80)),
    R('r8', 'p9', 'u9', 5, 'Snorkelling at Elephant Beach was magical.', 'approved', past(45)),
    R('r9', 'p10', 'u4', 5, 'Ubud and the beach stay were perfectly balanced.', 'approved', past(30)),
    R('r10', 'p12', 'u9', 4, 'Kids loved the desert safari.', 'approved', past(85)),
    R('r11', 'p6', 'u7', 3, 'Good trip but the lanes were crowded in the evening.', 'pending', past(5)),
    R('r12', 'p8', 'u1', 2, 'Spam link removed by moderator.', 'hidden', past(12)),
  ];
  const bookings = [
    B('b1', 'p1', 'u1', past(60), 2, 'completed', past(95)),
    B('b2', 'p3', 'u1', d[0], 2, 'confirmed', past(14)),
    B('b3', 'p4', 'u4', d[1], 2, 'pending', past(3)),
    B('b4', 'p5', 'u7', past(30), 1, 'completed', past(55)),
    B('b5', 'p2', 'u9', d[2], 4, 'confirmed', past(20)),
    B('b6', 'p10', 'u4', d[3], 2, 'cancelled', past(40)),
    B('b7', 'p7', 'u7', d[1], 2, 'pending', past(2)),
    B('b8', 'p9', 'u1', d[2], 2, 'rejected', past(25)),
    B('b9', 'p12', 'u9', past(90), 3, 'completed', past(130)),
  ];
  bookings.forEach((b) => {
    const u = users.find((x) => x.id === b.userId);
    b.lead = { name: u.name, email: u.email, phone: u.phone };
  });
  const goa = DESTINATIONS.find((x) => x.id === 'goa');
  const manali = DESTINATIONS.find((x) => x.id === 'manali');
  const trips = [
    { id: 'tr1', userId: 'u1', title: 'Goa with friends', destId: 'goa', start: past(60), end: past(57), travellers: 4, budget: 45000, type: 'Friends', accommodation: 'Standard', itinerary: buildItinerary(goa, 4) },
    { id: 'tr2', userId: 'u1', title: 'Manali winter escape', destId: 'manali', start: d[0], end: iso(addDays(new Date(d[0] + 'T00:00:00'), 4)), travellers: 2, budget: 60000, type: 'Couple', accommodation: 'Standard', itinerary: buildItinerary(manali, 5) },
  ];
  const E = (id, tripId, category, title, amount, date) => ({ id, tripId, category, title, amount, date });
  const expenses = [
    E('e1', 'tr1', 'Accommodation', 'Beachside stay (3 nights)', 14000, past(60)),
    E('e2', 'tr1', 'Transportation', 'Cab and scooter rental', 6500, past(59)),
    E('e3', 'tr1', 'Food', 'Meals and shacks', 8200, past(58)),
    E('e4', 'tr1', 'Activities', 'Water sports', 5400, past(58)),
    E('e5', 'tr1', 'Shopping', 'Souvenirs', 2300, past(57)),
    E('e6', 'tr1', 'Other', 'Tips and misc.', 900, past(57)),
    E('e7', 'tr2', 'Transportation', 'Volvo bus tickets', 4500, past(10)),
    E('e8', 'tr2', 'Accommodation', 'Hotel advance', 8000, past(8)),
  ];
  const saved = [
    { userId: 'u1', type: 'destination', refId: 'kyoto' },
    { userId: 'u1', type: 'destination', refId: 'bali' },
    { userId: 'u1', type: 'package', refId: 'p4' },
  ];
  return { session: null, users, destinations: DESTINATIONS, packages: PACKAGES, reviews, bookings, trips, expenses, saved, messages: [] };
}
