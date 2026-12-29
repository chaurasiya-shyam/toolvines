import {
  Banknote,
  Building2,
  Cloud,
  Database,
  Globe,
  HardDrive,
  Landmark,
  Laptop,
  Route,
  Satellite,
  Server,
  ShieldCheck,
  Smartphone,
  Store,
  User,
  type LucideIcon,
} from 'lucide-react';

export type Actor = { icon: LucideIcon; name: string };
/** `from` and `to` point at actors; the same number means the work happens in one place. */
export type Step = { title: string; text: string; from: number; to: number; says: string };
export type Explainer = { actors: Actor[]; steps: Step[]; remember: string[] };

export const EXPLAINERS: Record<string, Explainer> = {
  'how-internet-works': {
    actors: [{ icon: Laptop, name: 'Your device' }, { icon: Route, name: 'Your internet provider' }, { icon: Globe, name: 'Address book (DNS)' }, { icon: Server, name: 'Website' }],
    steps: [
      { title: 'You type a name', from: 0, to: 1, says: 'I want example.com', text: 'You type a web address or tap a link. Your phone or computer sends the request to your internet provider through Wi-Fi or mobile data.' },
      { title: 'The name becomes a number', from: 1, to: 2, says: 'Where is example.com?', text: 'Computers find each other by numbers, not names. A service called DNS works like a phone book: it takes the name and gives back the number of the right computer.' },
      { title: 'Your request travels', from: 0, to: 3, says: 'Please send the page', text: 'Your request goes from one network to the next, often through cables under the sea, until it reaches the computer that holds the website. This usually takes less than a second.' },
      { title: 'The page comes back in pieces', from: 3, to: 0, says: 'Here it is, in small packets', text: 'The page is cut into thousands of small packets. They may take different routes. Your device puts them back in order, and asks again for any that got lost.' },
      { title: 'Your browser draws it', from: 0, to: 0, says: 'Putting the page together', text: 'The browser reads the instructions, downloads the pictures, and shows the page. It keeps a copy of some parts so the next visit is faster.' },
    ],
    remember: ['The internet is the network of cables and computers. The web is only one of the things that use it.', 'More than 95% of data between continents goes through cables on the sea floor, not satellites.'],
  },
  'how-https-works': {
    actors: [{ icon: Laptop, name: 'Your browser' }, { icon: Route, name: 'Everyone in between' }, { icon: Server, name: 'Website' }],
    steps: [
      { title: 'Your browser says hello', from: 0, to: 2, says: 'Hello, can we talk privately?', text: 'When an address starts with https, your browser asks the website for a private connection. It also sends half of what is needed to make a secret key.' },
      { title: 'The website proves who it is', from: 2, to: 0, says: 'Here is my certificate', text: 'The website sends a certificate, which is like an identity card. It was issued by an organisation your browser already trusts. The website sends its half of the key too.' },
      { title: 'Your browser checks it', from: 0, to: 0, says: 'Right name? Still valid?', text: 'The browser checks the name, the dates and the signature. If something is wrong, you see a full page warning. Do not continue past it on a bank or shopping site.' },
      { title: 'Both sides make the same key', from: 0, to: 2, says: 'We now share a secret', text: 'Each side joins its own half with the other’s. Both arrive at the same secret key, and that key itself is never sent. Someone who saw every message still cannot work it out.' },
      { title: 'Now everything is locked', from: 2, to: 1, says: 'x9#kQ2!v…', text: 'Passwords, card numbers and pages are scrambled with that key. Someone on the same Wi-Fi can see which website you visit, but not what you read or type there.' },
    ],
    remember: ['The lock means the connection is private. It does not mean the website is honest. A fake shop can have a lock too.', 'Always read the name in the address bar before you type a password.'],
  },
  'how-gps-works': {
    actors: [{ icon: Satellite, name: 'Satellite 1' }, { icon: Satellite, name: 'Satellite 2' }, { icon: Satellite, name: 'Satellites 3 and 4' }, { icon: Smartphone, name: 'Your phone' }],
    steps: [
      { title: 'Satellites send the time', from: 0, to: 3, says: 'It is 10:00:00.000', text: 'About 30 GPS satellites circle Earth, 20,200 km up. Each one has a very exact clock and keeps sending two things: the time, and where it is.' },
      { title: 'Your phone measures the delay', from: 0, to: 3, says: 'That took 0.07 seconds', text: 'The signal moves at the speed of light. If it arrives 0.07 seconds later, the satellite is about 21,000 km away.' },
      { title: 'A second satellite narrows it down', from: 1, to: 3, says: 'I am 22,400 km from you', text: 'One distance puts you somewhere on a huge ball around that satellite. A second distance leaves only the ring where the two balls meet.' },
      { title: 'Two more give one point', from: 2, to: 3, says: 'Only one place fits', text: 'A third satellite leaves two points, and one of them is out in space. The fourth corrects the clock in your phone, which is far less exact than the ones in the satellites.' },
      { title: 'A dot on the map', from: 3, to: 3, says: 'You are here', text: 'Your phone now knows where it is, usually within 5 metres under open sky. The map picture itself comes from the internet or from maps you saved.' },
    ],
    remember: ['GPS only listens. The satellites do not know where you are.', 'It works without internet. Tall buildings, tunnels and thick walls make it worse.', 'India has its own system called NavIC. Many phones use GPS, NavIC, GLONASS and Galileo together.'],
  },
  'how-upi-works': {
    actors: [{ icon: Smartphone, name: 'Your UPI app' }, { icon: Landmark, name: 'Your bank' }, { icon: ShieldCheck, name: 'NPCI' }, { icon: Building2, name: 'Their bank' }, { icon: Store, name: 'Shop or friend' }],
    steps: [
      { title: 'You scan and enter the PIN', from: 0, to: 2, says: 'Pay ₹500 to shop@bank', text: 'You scan a QR code or type a UPI ID, then the amount and your UPI PIN. The PIN is locked on your phone. The app cannot read it.' },
      { title: 'NPCI passes it on', from: 2, to: 1, says: 'Please take ₹500', text: 'NPCI runs UPI. It connects all the banks. It finds which bank the UPI ID belongs to, and asks your bank to take the money.' },
      { title: 'Your bank checks', from: 1, to: 1, says: 'PIN right? Enough money?', text: 'Only your bank can check your PIN. If it is right and there is enough money, it takes ₹500 from your account.' },
      { title: 'The other bank adds it', from: 2, to: 3, says: 'Add ₹500', text: 'NPCI asks the other bank to add ₹500 to the shop’s account.' },
      { title: 'Everyone gets a message', from: 3, to: 4, says: '₹500 received', text: 'Both phones show the result, usually within a few seconds. The banks settle the total between themselves later in the day.' },
    ],
    remember: [
      'You never need your PIN to receive money. If someone asks for it, it is fraud.',
      'If money left your account but the payment failed, it should come back on its own: by the next day for a payment to a person, and within five working days for a shop. After that, complain in the app and to your bank.',
    ],
  },
  'how-cloud-computing-works': {
    actors: [{ icon: Smartphone, name: 'You' }, { icon: Globe, name: 'Nearby copy' }, { icon: Cloud, name: 'Traffic manager' }, { icon: Server, name: 'Computers' }, { icon: Database, name: 'Storage' }],
    steps: [
      { title: 'A copy close to you answers first', from: 0, to: 1, says: 'Show me the page', text: 'Pictures and pages that are the same for everyone are kept in many cities. The nearest one answers, so the page opens quickly.' },
      { title: 'New work goes to a traffic manager', from: 1, to: 2, says: 'This one needs fresh data', text: 'Things made just for you, such as your orders, must be worked out. A traffic manager sends each request to a computer that is not busy.' },
      { title: 'More computers join when it is busy', from: 2, to: 3, says: 'Festival sale: start 20 more', text: 'When many people come at once, more computers are switched on within minutes. When it is quiet, they are switched off. The company pays only for what it used.' },
      { title: 'Your data is kept in several places', from: 3, to: 4, says: 'Save this order', text: 'Orders, photos and messages are saved on more than one disk, usually in different buildings. If one fails, nothing is lost.' },
      { title: 'The answer comes back', from: 3, to: 0, says: 'Your order is placed', text: 'All of this usually takes less than a second.' },
    ],
    remember: ['The cloud is not in the sky. It is large buildings full of computers that companies rent by the hour.', 'You already use it: email, photo backup, films online and most apps.'],
  },
  'how-banks-create-money': {
    actors: [{ icon: User, name: 'You' }, { icon: Landmark, name: 'Your bank' }, { icon: Banknote, name: 'Borrower' }, { icon: HardDrive, name: 'Seller’s bank' }],
    steps: [
      { title: 'You put money in the bank', from: 0, to: 1, says: 'Deposit ₹10,000', text: 'Your account shows ₹10,000. You can use it at any time.' },
      { title: 'The bank gives a loan', from: 1, to: 2, says: 'Loan: ₹9,000', text: 'The bank keeps a part and gives a loan. It writes ₹9,000 into the borrower’s account. Your ₹10,000 is still there, so there is now ₹19,000 in the two accounts.' },
      { title: 'The loan is spent', from: 2, to: 3, says: 'Pays ₹9,000 for a scooter', text: 'The borrower buys something. The seller puts the ₹9,000 in another bank, which can lend out a part of it again.' },
      { title: 'It repeats, a little less each time', from: 3, to: 3, says: '₹9,000 → ₹8,100 → ₹7,290 …', text: 'Each round is smaller, because every bank keeps some. When loans are paid back, that money disappears again.' },
    ],
    remember: [
      'This is the classroom model. In real life banks lend first when they find good borrowers, and rules on capital and interest rates decide how much, more than the amount they keep.',
      'In India, deposits up to ₹5 lakh for each person in each bank are insured by DICGC.',
    ],
  },
};
