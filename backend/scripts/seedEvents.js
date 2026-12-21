import 'dotenv/config';

const API_URL =
  process.env.SEED_API_URL ||
  'http://localhost:8080/api';

const catalog = {
  Music: [
    'Midnight Frequencies',
    'Electric Echoes',
    'Indie After Dark',
    'Rhythm Republic',
    'Soulful Sundays',
    'Bassline Live',
    'The Acoustic Room',
    'Bollywood Beats',
    'Unplugged Stories',
    'City Soundscape',
    'Rock Revolution',
    'Jazz Under Stars',
    'Melody Junction',
    'The Vinyl Experience',
    'Soundwave Sessions',
  ],

  Sports: [
    'Champions League Night',
    'Cricket Super Clash',
    'Football Fever',
    'Grand Slam Arena',
    'The Basketball Battle',
    'Badminton Masters',
    'Pro Kabaddi Night',
    'Racing Championship',
    'Ultimate Volleyball',
    'City Marathon',
    'Table Tennis Open',
    'Hockey Showdown',
    'Boxing Fight Night',
    'Athletics Championship',
    'Premier Sports Cup',
  ],

  Comedy: [
    'The Punchline Club',
    'Comedy After Hours',
    'Stand Up Stories',
    'The Laugh Factory',
    'Weekend Roast',
    'Unfiltered Comedy',
    'The Funny Side',
    'Comedy Central Night',
    'Jokes Apart',
    'Laugh Therapy',
    'Mic Drop Comedy',
    'No Filter Live',
    'The Humor Room',
    'Seriously Funny',
    'Late Night Laughs',
  ],

  Theatre: [
    'Behind the Curtain',
    'The Last Act',
    'Shadows and Stories',
    'A Night of Drama',
    'The Silent Stage',
    'Letters Unspoken',
    'Once Upon a Stage',
    'The Final Scene',
    'Echoes of Yesterday',
    'The Missing Chapter',
    'Beyond the Script',
    'A Thousand Stories',
    'The Midnight Play',
    'Stage of Dreams',
    'Curtain Call',
  ],

  Festivals: [
    'Moonlight Carnival',
    'The Urban Festival',
    'Colors of Culture',
    'Food and Beats',
    'Summer Sound Festival',
    'The Art Collective',
    'City Lights Carnival',
    'Golden Hour Festival',
    'Weekend Wonderland',
    'The Creative Gathering',
    'Flavours of India',
    'Open Sky Festival',
    'The Cultural Escape',
    'Bloom Festival',
    'The Grand Carnival',
  ],
};

const images = {
  Music: [
    '1501386761578-eac5c94b800a',
    '1470229722913-7c0e2dbbafd3',
    '1514525253161-7a46d19cd819',
  ],

  Sports: [
    '1461896836934-ffe607ba8211',
    '1540747913346-19e32dc3e97e',
    '1574629810360-7efbbe195018',
  ],

  Comedy: [
    '1516280440614-37939bbacd81',
    '1527224857830-43a7acc85260',
    '1478737270239-2f02b77fc618',
  ],

  Theatre: [
    '1503095396549-807759245b35',
    '1507676184212-d03ab07a01bf',
    '1514306191717-452ec28c7814',
  ],

  Festivals: [
    '1459749411175-04bf5292ceea',
    '1492684223066-81342ee5ff30',
    '1511795409834-ef04bbd61622',
  ],
};

const cities = [
  'Pune',
  'Mumbai',
  'Bengaluru',
  'Delhi',
  'Hyderabad',
  'Goa',
];

const venues = {
  Music: 'Live Music Arena',
  Sports: 'City Sports Stadium',
  Comedy: 'The Comedy Lounge',
  Theatre: 'Grand Theatre',
  Festivals: 'Open Air Grounds',
};

const descriptions = {
  Music:
    'Enjoy an unforgettable evening of live music, immersive lighting and energetic performances.',

  Sports:
    'Experience thrilling competition and an exciting live sporting atmosphere.',

  Comedy:
    'An entertaining evening of stand-up performances, hilarious stories and laughter.',

  Theatre:
    'Discover captivating storytelling, dramatic performances and immersive stage production.',

  Festivals:
    'Celebrate creativity, entertainment and culture with an unforgettable festival experience.',
};

async function request(path, options = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });

  const body = await response.json();

  if (!response.ok) {
    throw new Error(
      body.message || `HTTP ${response.status}`
    );
  }

  return body;
}

async function seedEvents() {
  const email = process.env.SEED_ADMIN_EMAIL;
  const password = process.env.SEED_ADMIN_PASSWORD;

  if (!email || !password) {
    throw new Error('Admin credentials required.');
  }

  const login = await request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });

  const token = login.data.token;

  let created = 0;
  let failed = 0;

  for (const [category, titles] of Object.entries(catalog)) {
    const response = await request(
      `/events?category=${category}&limit=50`
    );

    const existing = Array.isArray(response.data)
      ? response.data
      : response.data?.events;

    if (!Array.isArray(existing)) {
      throw new Error('Invalid event response');
    }

    let count = existing.length;

    const existingTitles = new Set(
      existing.map((event) => event.title)
    );

    console.log(`\n${category}: ${count} existing events`);

    for (let i = 0; i < titles.length; i++) {
      if (count >= 15) break;

      const title = titles[i];

      if (existingTitles.has(title)) continue;

      const city = cities[i % cities.length];

      const date = new Date();
      date.setDate(date.getDate() + 20 + i * 4);
      date.setHours(18, 30, 0, 0);

      const photo =
        images[category][i % images[category].length];

      const imageUrl =
        `https://images.unsplash.com/photo-${photo}?w=1000&q=85`;

      try {
        await request('/events', {
          method: 'POST',

          headers: {
            Authorization: `Bearer ${token}`,
          },

          body: JSON.stringify({
            title,
            description: descriptions[category],
            category,
            venue: venues[category],
            city,
            eventDate: date.toISOString(),
            imageUrl,
            bannerUrl: imageUrl,
            price: 499 + (i % 7) * 250,
            totalSeats: 100 + (i % 3) * 50,
            isFeatured: i === 0,
          }),
        });

        created++;
        count++;
        existingTitles.add(title);

        console.log(`[CREATED] ${title} | ${city}`);

      } catch (error) {
        failed++;

        console.error(
          `[FAILED] ${title}: ${error.message}`
        );
      }
    }

    console.log(`${category} total: ${count}`);
  }

  console.log('\n--- SEED SUMMARY ---');
  console.log(`Created: ${created}`);
  console.log(`Failed: ${failed}`);

  if (failed) process.exitCode = 1;
}

seedEvents().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});