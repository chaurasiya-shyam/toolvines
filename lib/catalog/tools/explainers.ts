import type { Tool } from '@/lib/catalog/types';

export const explainersTools: Tool[] = [
  {
    id: 'how-internet-works',
    name: 'How the Internet Works',
    description: 'Follow a web page from the moment you type an address until it appears on your screen, in five short steps.',
    fullDescription:
      'What happens between typing an address and seeing the page? Follow the request to your internet provider, the address book of the internet and the website, then back to you, in five short steps in plain words.',
    categoryId: 'explainers',
    category: 'How Things Work',
    family: 'utility',
    icon: '🌐',
    featured: true,
    available: true,
    howToSteps: [
      { name: 'Press Next', text: 'Each step shows who is talking to whom and what they say.' },
      { name: 'Read the last box', text: 'It has the one or two things worth remembering.' },
    ],
    faq: [
      { question: 'What is DNS?', answer: 'It works like a phone book. It takes a name such as example.com and gives back the number of the computer that holds the website.' },
      { question: 'Is the internet the same as the web?', answer: 'No. The internet is the network of cables and computers. The web is one of the things that use it. Email and video calls are others.' },
      { question: 'Does the internet come from satellites?', answer: 'Mostly not. More than 95% of data between continents goes through cables on the sea floor.' },
    ],
    keywords: ['how the internet works', 'what is dns', 'how does the internet work', 'how a website loads', 'internet explained simply'],
  },
  {
    id: 'how-https-works',
    name: 'How HTTPS Keeps You Safe',
    description: 'What the lock in your browser means, how your password is hidden on the way, and what HTTPS does not protect you from.',
    fullDescription:
      'See how your browser and a website agree on a secret key, how it checks the website is the right one, and why a lock does not mean a shop is honest. Five short steps in plain words.',
    categoryId: 'explainers',
    category: 'How Things Work',
    family: 'utility',
    icon: '🔒',
    featured: true,
    available: true,
    howToSteps: [
      { name: 'Press Next', text: 'Follow the messages between your browser and the website.' },
      { name: 'Read the last box', text: 'It explains what the lock does not promise.' },
    ],
    faq: [
      { question: 'Is a website with a lock always safe?', answer: 'No. The lock means nobody on the way can read or change what you send. The website itself can still be fake, so check the name in the address bar.' },
      { question: 'Can someone on the same Wi-Fi see my password?', answer: 'Not on an https page. They may see which website you visit, but not what you type or read there.' },
      { question: 'What should I do when the browser shows a warning page?', answer: 'Go back. It means your browser could not be sure who it is talking to. Never continue on a bank or shopping site.' },
    ],
    keywords: ['how https works', 'what does the lock mean', 'is https safe', 'https explained', 'what is a website certificate'],
  },
  {
    id: 'how-gps-works',
    name: 'How GPS Works',
    description: 'How your phone finds where you are using satellites, why it needs four of them, and why it works without internet.',
    fullDescription:
      'Your phone listens to satellites 20,200 km away and works out where you are from tiny delays in their signals. See how in five short steps in plain words.',
    categoryId: 'explainers',
    category: 'How Things Work',
    family: 'utility',
    icon: '📍',
    featured: true,
    available: true,
    howToSteps: [
      { name: 'Press Next', text: 'Watch one satellite after another narrow down where you are.' },
      { name: 'Read the last box', text: 'It clears up common myths about GPS.' },
    ],
    faq: [
      { question: 'Can GPS satellites see where I am?', answer: 'No. They only send signals and your phone only listens. An app on your phone can share your location, but the satellites cannot.' },
      { question: 'Does GPS work without internet?', answer: 'Yes. Finding your position needs no internet. The map picture does, unless you saved it earlier.' },
      { question: 'Why does it need four satellites?', answer: 'Three give your position. The fourth corrects the clock in your phone, which is far less exact than the clocks in the satellites.' },
    ],
    keywords: ['how gps works', 'does gps need internet', 'how does my phone know where i am', 'gps satellites', 'navic and gps'],
  },
  {
    id: 'how-upi-works',
    name: 'How UPI Works',
    description: 'What happens in the few seconds after you enter your UPI PIN, and what to do when money is cut but the payment fails.',
    fullDescription:
      'Follow ₹500 from your UPI app to a shop: your bank, NPCI, the other bank and the messages in between. Includes what to do when a payment gets stuck, and the one rule that stops most UPI fraud.',
    categoryId: 'explainers',
    category: 'How Things Work',
    family: 'utility',
    icon: '💸',
    featured: true,
    available: true,
    howToSteps: [
      { name: 'Press Next', text: 'Follow the payment from your phone to the shop.' },
      { name: 'Read the last box', text: 'It covers failed payments and fraud.' },
    ],
    faq: [
      { question: 'Do I need my PIN to receive money?', answer: 'Never. The PIN is only for sending money or checking your balance. Anyone who asks for it so that you can “receive” money is trying to cheat you.' },
      { question: 'Money was cut but the payment failed. What now?', answer: 'It should come back on its own: by the next day for a payment to a person, and within five working days for a shop. If it does not, complain in the app and to your bank.' },
      { question: 'Can the app see my PIN?', answer: 'No. It is locked on your phone, and only your bank can check it.' },
    ],
    keywords: ['how upi works', 'upi payment failed money deducted', 'what is npci', 'is upi safe', 'upi pin to receive money'],
  },
  {
    id: 'how-cloud-computing-works',
    name: 'How the Cloud Works',
    description: 'What “the cloud” really is, and what happens when a website suddenly gets a million visitors.',
    fullDescription:
      'Where your photos and orders are kept, how websites stay up during a big sale, and what companies pay for when they use the cloud. Five short steps in plain words.',
    categoryId: 'explainers',
    category: 'How Things Work',
    family: 'utility',
    icon: '☁️',
    featured: true,
    available: true,
    howToSteps: [
      { name: 'Press Next', text: 'Follow one request from your phone to the storage and back.' },
      { name: 'Read the last box', text: 'It explains the cloud in one sentence.' },
    ],
    faq: [
      { question: 'What is the cloud?', answer: 'Large buildings full of computers that companies rent by the hour instead of buying their own.' },
      { question: 'Do I already use it?', answer: 'Almost certainly. Email, photo backup, films online and most apps run there.' },
      { question: 'Can my data be lost?', answer: 'Good services keep it on several disks, usually in different buildings. Still keep your own copy of anything you cannot replace.' },
    ],
    keywords: ['how the cloud works', 'what is cloud computing', 'cloud explained simply', 'where is the cloud', 'cloud storage meaning'],
  },
  {
    id: 'how-banks-create-money',
    name: 'How Banks Create Money',
    description: 'How a ₹10,000 deposit can turn into much more money through loans, and why the real world is less simple.',
    fullDescription:
      'When a bank gives a loan it writes new money into an account. Follow a ₹10,000 deposit through several banks in four short steps, and see where the classroom model differs from real life.',
    categoryId: 'explainers',
    category: 'How Things Work',
    family: 'utility',
    icon: '🏦',
    featured: true,
    available: true,
    howToSteps: [
      { name: 'Press Next', text: 'Follow the deposit from one bank to the next.' },
      { name: 'Read the last box', text: 'It explains what the simple model leaves out.' },
    ],
    faq: [
      { question: 'Do banks lend my own money?', answer: 'Not directly. Your balance stays the same. The bank writes a new amount into the borrower’s account, so the total goes up.' },
      { question: 'Can banks create as much as they like?', answer: 'No. Rules on capital, interest rates and the number of good borrowers all limit it. When loans are paid back, that money disappears again.' },
      { question: 'Is my deposit safe?', answer: 'In India, deposits up to ₹5 lakh for each person in each bank are insured by DICGC.' },
    ],
    keywords: ['how banks create money', 'how do banks make money from loans', 'what is money multiplier', 'how loans create money', 'is my bank deposit insured'],
  },
];
