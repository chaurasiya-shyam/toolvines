import type { Tool } from '@/lib/catalog/types';

export const explainersTools: Tool[] = [
  {
    id: 'how-internet-works',
    name: 'How Internet Works Explainer',
    description: 'Visualize how data travels from your web browser to DNS resolvers, hosts, and back in a step-by-step interactive flow.',
    fullDescription:
      'An educational, interactive presentation detailing the journey of a web request. Features an animated path from client to DNS resolver, HTTP request headers formatting, routing through network servers, and parsing response packets (HTML, CSS, JS) to render web interfaces.',
    categoryId: 'explainers',
    category: 'How It Works Explainers',
    family: 'utility',
    icon: '🌐',
    rating: 4.9,
    reviews: 142,
    featured: true,
    available: true,
    howToSteps: [
      {
        name: 'Open the Explainer',
        text: 'View the visual network architecture layout showing the browser client, DNS resolver, and web host server.',
      },
      {
        name: 'Advance the Request Flow',
        text: 'Click Next Step to watch the request payload travel to the DNS resolver to map the URL domain name into a target server IP.',
      },
      {
        name: 'Query the Web Server',
        text: 'Observe the client fetch assets directly from the target IP using HTTP request headers.',
      },
      {
        name: 'Parse and Render Page',
        text: 'Watch the server return response headers and package assets. See how the browser compiles the HTML/CSS/JS payload.',
      },
    ],
    faq: [
      {
        question: 'What is a DNS resolver?',
        answer: 'A Domain Name System (DNS) resolver acts as the phone book of the internet. It translates human-readable domain names (like google.com) into machine-readable IP addresses (like 142.250.190.46) so browsers can locate host servers.',
      },
      {
        question: 'How does a browser render HTML and CSS?',
        answer: 'The browser parses the HTML markup to build the Document Object Model (DOM) tree, parses the CSS stylesheet to build the CSSOM tree, and combines them to form a Render Tree. It then calculates the layout of elements and paints them onto the screen.',
      },
      {
        question: 'What is TCP/IP?',
        answer: 'Transmission Control Protocol (TCP) and Internet Protocol (IP) are core protocols that define how data is packetized, addressed, routed, and safely transmitted across the global internet infrastructure.',
      },
    ],
    keywords: [
      'how internet works',
      'dns resolver tutorial',
      'web request lifecycle',
      'how dns works',
      'http packet flow',
      'browser rendering engine'
    ],
  },
  {
    id: 'how-https-works',
    name: 'How HTTPS Works Explainer',
    description: 'Understand encryption, SSL/TLS handshakes, and secure web communications through interactive step-by-step comparisons.',
    fullDescription:
      'A visual simulation explaining public key cryptography and security. Includes a side-by-side data privacy toggle to compare plaintext HTTP vulnerabilities with secure HTTPS encrypted payloads, rendering hands-on SSL/TLS handshake certificates.',
    categoryId: 'explainers',
    category: 'How It Works Explainers',
    family: 'utility',
    icon: '🔒',
    rating: 4.8,
    reviews: 95,
    featured: true,
    available: true,
    howToSteps: [
      {
        name: 'Initiate Secure Handshake',
        text: 'Advance the steps to watch the client browser request a secure SSL/TLS connection from the host.',
      },
      {
        name: 'Exchange Public Keys',
        text: 'Observe the server sending its TLS certificate containing a public key. Watch the browser verify it via a Certificate Authority.',
      },
      {
        name: 'Generate Symmetric Session Keys',
        text: 'Watch the browser generate a temporary symmetric key, encrypt it with the public key, and send it to the server.',
      },
      {
        name: 'Toggle Plaintext vs Encrypted Views',
        text: 'Use the HTTP vs HTTPS toggle to inspect the raw data packets and notice how plaintext is converted to unreadable cipher text.',
      },
    ],
    faq: [
      {
        question: 'What is the difference between symmetric and asymmetric encryption?',
        answer: 'Asymmetric encryption uses a public key (for encryption) and a private key (for decryption) to safely exchange details. Symmetric encryption uses a single shared key for both encryption and decryption, which is faster and used for the main data transfer session once the handshake succeeds.',
      },
      {
        question: 'What does the SSL/TLS handshake accomplish?',
        answer: 'The handshake validates the identity of the website server (using certificates signed by trusted authorities), establishes the protocol version, and generates shared symmetric session keys to encrypt subsequent communication.',
      },
      {
        question: 'Can HTTPS prevent all hacking attacks?',
        answer: 'HTTPS encrypts data in transit between the client and server, preventing eavesdropping and tampering (Man-in-the-Middle attacks). However, it does not protect against server hacks, database breaches, or phishing scams once data is stored.',
      },
    ],
    keywords: [
      'how https works',
      'ssl tls handshake animation',
      'public key cryptography',
      'http vs https security',
      'symmetric vs asymmetric keys',
      'certificate authority'
    ],
  },
  {
    id: 'how-gps-works',
    name: 'How GPS Works Explainer',
    description: 'Visualize how satellite constellations calculate your global coordinates and elevation using signal triangulation.',
    fullDescription:
      'A 3D graphics simulator illustrating the Global Positioning System. Features a virtual earth orbit model using React Three Fiber, demonstrating how 3 to 4 satellites transmit timestamped signals to calculate receiver coordinates via trilateration math.',
    categoryId: 'explainers',
    category: 'How It Works Explainers',
    family: 'utility',
    icon: '🛰️',
    rating: 4.9,
    reviews: 167,
    featured: true,
    available: true,
    howToSteps: [
      {
        name: 'View Satellite Constellation',
        text: 'Inspect the orbiting GPS satellites around the 3D virtual globe model.',
      },
      {
        name: 'Trigger Satellite Signals',
        text: 'Observe the satellites broadcasting synchronized timestamped radio wave packets.',
      },
      {
        name: 'Observe Sphere Intersection',
        text: 'Watch the signals form distance spheres. The point where the spheres overlap determines the exact user position.',
      },
      {
        name: 'Inspect Trilateration Math',
        text: 'Review the calculated coordinate outputs and understand how elevation, latitude, and longitude are derived.',
      },
    ],
    faq: [
      {
        question: 'How many satellites are required to calculate a GPS location?',
        answer: 'At least four satellites are required to calculate a precise 3D GPS location. Three satellites are used to determine latitude, longitude, and altitude via trilateration, while the fourth satellite corrects the time delay between the receiver clock and the atomic clocks on board the satellites.',
      },
      {
        question: 'How does GPS calculate the distance to a satellite?',
        answer: 'Distance is calculated by multiplying the speed of light by the time travel duration of the signal (Distance = Speed of Light * Time of Flight). The satellite embeds a precise timestamp of when the signal was sent, and the receiver measures exactly when it arrived.',
      },
      {
        question: 'What is the difference between triangulation and trilateration?',
        answer: 'Triangulation calculates position by measuring angles between reference points. GPS, however, uses trilateration, which calculates position by measuring distances (radii of spheres) from reference satellites.',
      },
    ],
    keywords: [
      'how gps works',
      'satellite trilateration simulator',
      'gps triangulation 3d',
      'global positioning system math',
      'how satellite navigation works',
      'atomic clock gps'
    ],
  },
  {
    id: 'how-upi-works',
    name: 'How UPI Works Explainer',
    description: 'Analyze the real-time transaction journey between sender, banking systems, NPCI, and receiver in India\'s Unified Payments Interface.',
    fullDescription:
      'A step-by-step transaction simulator for UPI (Unified Payments Interface). Animates the packet routing from sender UPI app to PSP banks, NPCI central switches, bank APIs, and receiver accounts in real time, mirroring India\'s flagship digital currency flow.',
    categoryId: 'explainers',
    category: 'How It Works Explainers',
    family: 'utility',
    icon: '💳',
    rating: 4.9,
    reviews: 211,
    featured: true,
    available: true,
    howToSteps: [
      {
        name: 'Initiate Transfer Request',
        text: 'Simulate entering a receiver UPI ID (VPA) or scanning a QR code and tap Send.',
      },
      {
        name: 'Debit Bank Account',
        text: 'Watch your PSP Bank request debit clearance. Verify the secure MPIN credentials step.',
      },
      {
        name: 'Route via NPCI Switch',
        text: 'Observe NPCI routing the transaction, resolving the virtual payment address, and locating the receiver bank.',
      },
      {
        name: 'Credit Recipient Account',
        text: 'Follow the Credit request to the receiver bank. Watch the transaction complete with a successful green screen indicator.',
      },
    ],
    faq: [
      {
        question: 'What is NPCI\'s role in UPI?',
        answer: 'The National Payments Corporation of India (NPCI) operates the central switch and routing infrastructure for UPI. It validates transaction details, maps virtual addresses (VPA) to actual bank account numbers, and ensures secure interbank clearing.',
      },
      {
        question: 'What is a VPA?',
        answer: 'A Virtual Payment Address (VPA) is a unique identifier (like name@bank) that acts as an alias for a bank account. It allows users to send and receive money without sharing sensitive bank account numbers or IFSC codes.',
      },
      {
        question: 'How does UPI manage instant settlement?',
        answer: 'UPI sits on top of the IMPS (Immediate Payment Service) network, which is integrated with bank ledger systems. Transactions are settled in real time, 24/7/365, using standardized secure API protocols.',
      },
    ],
    keywords: [
      'how upi works',
      'unified payments interface routing',
      'npci switch flow',
      'upi payment transaction journey',
      'how digital payments work india',
      'vpa address mapping'
    ],
  },
  {
    id: 'how-cloud-computing-works',
    name: 'How Cloud Computing Works Explainer',
    description: 'Explore dynamic server architecture, load balancers, database storage, auto-scaling, and content delivery networks.',
    fullDescription:
      'An interactive AWS-style cloud topology visualizer using React Flow. Demonstrates network routing from users to edge CDNs, server load balancers, dynamically scaling instances, distributed SQL databases, and static object buckets.',
    categoryId: 'explainers',
    category: 'How It Works Explainers',
    family: 'utility',
    icon: '☁️',
    rating: 4.8,
    reviews: 118,
    featured: true,
    available: true,
    howToSteps: [
      {
        name: 'Query the CDN Edge',
        text: 'Inspect how requests from users are served from Content Delivery Network (CDN) edge cache locations first.',
      },
      {
        name: 'Distribute via Load Balancer',
        text: 'Watch the load balancer balance traffic requests across active application instances.',
      },
      {
        name: 'Scale Application Nodes',
        text: 'Increase simulated network traffic to watch auto-scaling triggers spin up extra server instances.',
      },
      {
        name: 'Coordinate Database & Storage',
        text: 'Inspect read/write query flows to database clusters and media assets retrieved from static bucket storage.',
      },
    ],
    faq: [
      {
        question: 'What does a Load Balancer do in the cloud?',
        answer: 'A load balancer acts as a traffic traffic coordinator. It distributes incoming client requests across a pool of application servers (instances) to prevent any single server from overloading, ensuring high availability.',
      },
      {
        question: 'What is the role of a Content Delivery Network (CDN)?',
        answer: 'A CDN caches static assets (images, stylesheets, videos) at edge servers located close to the users. This minimizes the distance data travels, significantly reducing page load times (latency) and reducing server load.',
      },
      {
        question: 'How does cloud auto-scaling work?',
        answer: 'Auto-scaling monitors server parameters (like CPU usage or concurrent request volume) and dynamically updates the size of the instance pool. If load increases, new servers are added; when load drops, instances are decommissioned to save costs.',
      },
    ],
    keywords: [
      'how cloud computing works',
      'cloud server architecture visualizer',
      'load balancer cdn cache',
      'auto scaling cloud instances',
      'object storage db replication',
      'how does the cloud work'
    ],
  },
  {
    id: 'how-banks-create-money',
    name: 'How Banks Create Money Explainer',
    description: 'Understand fractional reserve banking, reserve ratios, and the money multiplier effect using interactive sliders.',
    fullDescription:
      'An economics math tool demonstrating money creation in commercial banking. Features deposit-and-loan sliders, adjusting reserve requirements, and visualizing the compounding lending cycles through Recharts bar graphs.',
    categoryId: 'explainers',
    category: 'How It Works Explainers',
    family: 'utility',
    icon: '🏦',
    rating: 4.8,
    reviews: 104,
    featured: true,
    available: true,
    howToSteps: [
      {
        name: 'Define Initial Cash Deposit',
        text: 'Input the initial physical cash amount deposited into the banking system.',
      },
      {
        name: 'Adjust Reserve Requirement',
        text: 'Slide the Reserve Ratio control to set the reserve percentage banks must hold in cash reserves.',
      },
      {
        name: 'Run Iterative Lending Cycles',
        text: 'Observe how banks retain the required reserve and lend out the remaining excess reserves, expanding broad money.',
      },
      {
        name: 'Analyze Multiplier Calculations',
        text: 'Examine the charts to see the total expanded money supply contrast against the base cash deposit.',
      },
    ],
    faq: [
      {
        question: 'What is fractional reserve banking?',
        answer: 'Fractional reserve banking is a system where commercial banks only keep a fraction of their depositors\' funds in cash reserves (held at the central bank or vault) and lend out the remaining excess reserves to borrowers.',
      },
      {
        question: 'How do bank loans create new money?',
        answer: 'When a bank issues a loan, it does not give out physical cash. Instead, it writes a digital credit to the borrower\'s account. This credit increases the total amount of checkable bank deposits in the economy, effectively creating new book money.',
      },
      {
        question: 'What is the Money Multiplier formula?',
        answer: 'The money multiplier represents the maximum factor by which money supply can expand. It is calculated as 1 divided by the reserve requirement ratio (Multiplier = 1 / Reserve Ratio). For example, a 10% reserve ratio yields a multiplier of 10.',
      },
    ],
    keywords: [
      'how banks create money',
      'fractional reserve banking simulation',
      'money multiplier calculator',
      'commercial bank lending cycles',
      'reserve ratio money supply',
      'economics money creation'
    ],
  },
  {
    id: 'human-body-explorer',
    name: 'Human Body 3D Anatomical Explorer',
    description: 'Explore the skeletal, muscular, circulatory, nervous, and respiratory systems of the human body through interactive SVG layers.',
    fullDescription: 'An interactive, educational anatomical reference tool. Allows users to toggle vector layers representing the skeletal, muscular, circulatory, nervous, and respiratory systems, click specific organs (like the heart or lungs) to view clinical fact cards, and observe animated pulse flows.',
    categoryId: 'explainers',
    category: 'How It Works Explainers',
    family: 'utility',
    icon: '👤',
    rating: 4.9,
    reviews: 167,
    featured: true,
    available: true,
    howToSteps: [
      { name: 'Toggle System Layers', text: 'Select layers on the controller panel (skeletal, muscular, circulatory, nervous, respiratory) to view overlays.' },
      { name: 'Select Target Organ', text: 'Click on any highlighted organ path to open its diagnostic fact sheet.' },
      { name: 'Animate Circulation Flow', text: 'Click on the heart node to trigger an active arterial blood flow loop animation.' }
    ],
    faq: [
      { question: 'Is this medical grade illustration?', answer: 'This tool is designed as a high-fidelity visual reference guide for students and teachers. It is not intended for diagnostic or medical advice.' },
      { question: 'What is the role of the circulatory system?', answer: 'The circulatory system consists of the heart and blood vessels. It pumps oxygen, nutrients, and hormones to cells, while removing waste products like carbon dioxide.' }
    ],
    keywords: ['human body explorer', 'anatomical system layers map', 'interactive skeleton muscles', 'circulatory system blood flow', 'respiratory lung nodes popup']
  },
  {
    id: 'earth-history-timeline',
    name: 'Geological Earth History Timeline',
    description: 'Journey through 4.5 billion years of Earth history. Zoom into major epochs, geological eras, and mass extinctions.',
    fullDescription: 'A zoomable geological reference timeline spanning from Earth\'s formation 4.5 billion years ago to modern day. Employs non-linear logarithmic scaling to compress Hadean epochs while expanding Holocene events. Fully deep-linked to direct anchors.',
    categoryId: 'explainers',
    category: 'How It Works Explainers',
    family: 'utility',
    icon: '⏳',
    rating: 4.9,
    reviews: 182,
    featured: true,
    available: true,
    howToSteps: [
      { name: 'Scrub Geological Timeline', text: 'Scroll or drag the horizontal scale to navigate across geological eras.' },
      { name: 'Zoom Into Recent Eras', text: 'Use the zoom controls to expand recent Cenozoic or Anthropocene epochs.' },
      { name: 'Inspect Era Details', text: 'Click any major timeline milestone (e.g., Cambrian explosion, asteroid impact) to review paleoclimate summaries.' }
    ],
    faq: [
      { question: 'How old is the Earth?', answer: 'The Earth is estimated to be approximately 4.54 billion years old, based on radiometric age-dating of meteorite material and the oldest known terrestrial rocks.' },
      { question: 'What was the Cambrian Explosion?', answer: 'Occurring around 541 million years ago, the Cambrian explosion was a rapid evolutionary event where most major animal phyla first appeared in the fossil record.' }
    ],
    keywords: ['earth history timeline', 'geological eras interactive map', 'dinosaur mass extinction date', 'cambrian explosion timeline zoom', 'hadean archean proterozoic epochs']
  }
];
