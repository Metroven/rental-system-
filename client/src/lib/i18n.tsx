'use client';
import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from 'react';

const sw = {
  login: 'Ingia', loginTitle: 'Karibu tena', emailOrPhone: 'Barua pepe au simu', password: 'Nenosiri',
  noAccount: 'Huna akaunti? Jisajili', haveAccount: 'Tayari una akaunti? Ingia', register: 'Jisajili',
  name: 'Jina kamili', phone: 'Namba ya simu', email: 'Barua pepe', iAm: 'Mimi ni', roleClient: 'Mpangaji', roleOwner: 'Mmiliki',
  home: 'Nyumbani', search: 'Tafuta eneo au nyumba', all: 'Zote', ROOM: 'Chumba', APARTMENT: 'Apartment', HOUSE: 'Nyumba',
  list: 'Orodha', map: 'Ramani', noResults: 'Hakuna nyumba zilizopatikana', loading: 'Inapakia...',
  details: 'Maelezo Nyumba', price: 'Bei', rooms: 'Vyumba', area: 'Eneo', description: 'Maelezo', mapTitle: 'Mapa',
  contactOwner: 'Wasiliana na Mmiliki', callOwner: 'Piga simu', whatsapp: 'WhatsApp', sendMessage: 'Tuma ujumbe',
  messagePlaceholder: 'Andika ujumbe kwa mmiliki...', send: 'Tuma', messageSent: 'Ujumbe umetumwa kwa mmiliki',
  save: 'Hifadhi', saved: 'Imehifadhiwa', addHouse: 'Ongeza Nyumba', addPhotos: 'Ongeza picha', title: 'Kichwa cha tangazo',
  type: 'Aina', bathrooms: 'Bafu', address: 'Anwani (hiari)', otherArea: 'Eneo lingine', chooseArea: 'Chagua eneo',
  pinHint: 'Bonyeza kwenye ramani au buruta alama kuweka mahali', saveHouse: 'Weka Nyumba', saving: 'Inahifadhi...',
  ownersOnly: 'Ni wamiliki tu wanaoweza kuongeza nyumba. Jisajili kama Mmiliki.', profile: 'Profaili', myHouses: 'Nyumba Zangu',
  noSavedHouses: 'Hujahifadhi nyumba yoyote', noMyHouses: 'Hujaongeza nyumba bado', logout: 'Toka',
  pending: 'Inasubiri idhini', rented: 'Imepangishwa', mapUnavailable: 'Ramani haipatikani. Weka NEXT_PUBLIC_GOOGLE_MAPS_KEY.',
  back: 'Rudi', language: 'Lugha', changePhoto: 'Badilisha picha', continue: 'Endelea', loginRequired: 'Ingia kwanza ili kuendelea',
  photosFailed: 'Nyumba imehifadhiwa, lakini picha hazikupakiwa', perMonth: 'kwa mwezi', yourHouse: 'Hii ni nyumba yako',
  descPlaceholder: 'Maelezo mafupi (maji, umeme, usafiri...)', rentPlaceholder: 'Bei kwa mwezi (Tsh)',
  inbox: 'Ujumbe', admin: 'Msimamizi', adminDashboard: 'Dashibodi ya Msimamizi', adminOnly: 'Ukurasa huu ni wa msimamizi tu',
  overview: 'Muhtasari', listings: 'Matangazo', users: 'Watumiaji', searchUsers: 'Tafuta mtumiaji',
  statUsers: 'Watumiaji', statOwners: 'Wamiliki', statClients: 'Wapangaji', statHouses: 'Nyumba zote', statAvailable: 'Zinapatikana',
  statPending: 'Zinasubiri', statRented: 'Zimepangishwa', statHidden: 'Zimefichwa', statInquiries: 'Ujumbe uliotumwa', statSaved: 'Zilizohifadhiwa',
  st_PENDING: 'Inasubiri', st_AVAILABLE: 'Inapatikana', st_RENTED: 'Imepangishwa', st_HIDDEN: 'Imefichwa',
  role_ADMIN: 'Msimamizi', role_OWNER: 'Mmiliki', role_CLIENT: 'Mpangaji', owner: 'Mmiliki', housesCount: 'Nyumba',
  noInquiries: 'Hakuna ujumbe bado', chAPP: 'Ujumbe', chCALL: 'Alipiga simu', chWHATSAPP: 'Alitumia WhatsApp', emailAction: 'Barua pepe',
  view: 'Tazama', youLabel: 'Wewe',
  minPrice: 'Bei ya chini', maxPrice: 'Bei ya juu', requestBooking: 'Omba kupanga', bookingSent: 'Ombi lako limetumwa kwa mmiliki',
  bookings: 'Maombi ya kupanga', moveInDate: 'Tarehe ya kuhamia', receivedRequests: 'Maombi yaliyopokelewa', myRequests: 'Maombi yangu',
  noBookings: 'Hakuna maombi bado', approve: 'Kubali', reject: 'Kataa', cancelRequest: 'Ghairi ombi', confirmAction: 'Una uhakika?',
  bk_PENDING: 'Inasubiri', bk_APPROVED: 'Imekubaliwa', bk_REJECTED: 'Imekataliwa', bk_CANCELLED: 'Imeghairiwa',
  heroTitle: 'Pata nyumba yako.', heroSub: 'Vyumba, apartment na nyumba kote Tanzania.', monthlyRental: 'Kwa mwezi', shortStay: 'Muda mfupi',
  perNight: 'kwa usiku', nightPlaceholder: 'Bei kwa usiku (Tsh)', checkIn: 'Tarehe ya kuingia', checkOut: 'Tarehe ya kutoka', filters: 'Vichujio',
  ban: 'Fungia', unban: 'Ondoa zuio', banReason: 'Kwa nini unafungia tangazo hili?', st_BANNED: 'Imefungiwa',
  privacy: 'Sera ya Faragha', agreePrivacy: 'Nina miaka 18 au zaidi, na nimesoma na kukubali',
  rentAndLeases: 'Kodi na mikataba', newLease: 'Ongeza mkataba', chooseHouse: 'Chagua nyumba', chooseTenant: 'Chagua mpangaji',
  tenantHelp: 'Wanaonekana waliokutumia ujumbe au ombi kuhusu nyumba hii.', startDate: 'Tarehe ya kuanza', endDate: 'Tarehe ya mwisho',
  noLeases: 'Hakuna mikataba bado', myRent: 'Kodi yangu', ended: 'Umeisha', owed: 'Deni', allPaid: 'Hakuna deni', payments: 'Malipo',
  paid: 'Imelipwa', partPaid: 'Imelipwa sehemu', unpaid: 'Haijalipwa', receipt: 'Risiti', deletePayment: 'Futa malipo',
  forMonth: 'Kwa mwezi wa', amount: 'Kiasi', method: 'Njia ya malipo', paidOn: 'Tarehe ya malipo', note: 'Maelezo (hiari)',
  recordPayment: 'Hifadhi malipo', endLease: 'Maliza mkataba', print: 'Chapisha', pm_MOBILE: 'Simu', pm_CASH: 'Taslimu', pm_BANK: 'Benki',
  chatSend: 'Tuma ujumbe', messageOwner: 'Chati na mmiliki', typeMessage: 'Andika ujumbe', noMessages: 'Hakuna mazungumzo bado',
  contactRequests: 'Maombi ya mawasiliano', aboutHouse: 'Kuhusu nyumba hii',
  rentDue: 'Kodi unayodaiwa', rentSoon: 'Kodi ya mwezi ujao inakaribia', reportListing: 'Ripoti tangazo hili', reportSent: 'Asante. Msimamizi atakagua.',
  rp_FRAUD: 'Ulaghai', rp_WRONG_INFO: 'Taarifa si sahihi', rp_TAKEN: 'Imeshapangishwa', rp_OTHER: 'Nyingine', reports: 'Ripoti za matangazo',
  noReports: 'Hakuna ripoti', dismiss: 'Puuza', verifiedOwner: 'Mmiliki aliyethibitishwa', verify: 'Thibitisha', unverify: 'Ondoa uthibitisho',
  repairs: 'Matengenezo', reportProblem: 'Ripoti tatizo', problemTitle: 'Tatizo ni nini?', noRepairs: 'Hakuna maombi ya matengenezo',
  mt_OPEN: 'Mpya', mt_IN_PROGRESS: 'Inashughulikiwa', mt_DONE: 'Imekamilika', nearMe: 'Karibu nami', noLocation: 'Imeshindwa kupata mahali ulipo',
  deleteAccount: 'Futa akaunti yangu', deleteWarning: 'Akaunti, nyumba, picha na ujumbe wako vitafutwa kabisa. Weka nenosiri kuthibitisha.',
  region: 'Mkoa', allRegions: 'Mikoa yote', allAreas: 'Maeneo yote', editHouse: 'Hariri nyumba', saveChanges: 'Hifadhi mabadiliko',
  deleteHouse: 'Futa nyumba', confirmDeleteHouse: 'Una uhakika unataka kufuta nyumba hii? Huwezi kuirudisha.',
  markRented: 'Weka imepangishwa', markAvailable: 'Weka inapatikana', close: 'Funga', previous: 'Iliyopita', next: 'Inayofuata',
  managePhotos: 'Picha za nyumba', deletePhoto: 'Futa picha', confirmDeletePhoto: 'Una uhakika unataka kufuta picha hii?',
  maxPhotos: 'Mwisho ni picha 8 kwa kila nyumba', photoTooBig: 'Kila picha iwe chini ya MB 5',
} as const;

type Dict = Record<keyof typeof sw, string>;

const en: Dict = {
  login: 'Login', loginTitle: 'Welcome back', emailOrPhone: 'Email or phone', password: 'Password',
  noAccount: 'No account? Sign up', haveAccount: 'Already have an account? Log in', register: 'Sign up',
  name: 'Full name', phone: 'Phone number', email: 'Email', iAm: 'I am a', roleClient: 'Tenant', roleOwner: 'Owner',
  home: 'Home', search: 'Search area or house', all: 'All', ROOM: 'Room', APARTMENT: 'Apartment', HOUSE: 'House',
  list: 'List', map: 'Map', noResults: 'No houses found', loading: 'Loading...',
  details: 'House details', price: 'Price', rooms: 'Rooms', area: 'Area', description: 'Description', mapTitle: 'Map',
  contactOwner: 'Contact owner', callOwner: 'Call', whatsapp: 'WhatsApp', sendMessage: 'Send message',
  messagePlaceholder: 'Write a message to the owner...', send: 'Send', messageSent: 'Message sent to the owner',
  save: 'Save', saved: 'Saved', addHouse: 'Add house', addPhotos: 'Add photos', title: 'Listing title',
  type: 'Type', bathrooms: 'Bathrooms', address: 'Address (optional)', otherArea: 'Other area', chooseArea: 'Choose area',
  pinHint: 'Tap the map or drag the pin to set the location', saveHouse: 'Save house', saving: 'Saving...',
  ownersOnly: 'Only owners can add houses. Sign up as an Owner.', profile: 'Profile', myHouses: 'My houses',
  noSavedHouses: 'You have not saved any house', noMyHouses: 'You have not added any house yet', logout: 'Log out',
  pending: 'Awaiting approval', rented: 'Rented', mapUnavailable: 'Map unavailable. Set NEXT_PUBLIC_GOOGLE_MAPS_KEY.',
  back: 'Back', language: 'Language', changePhoto: 'Change photo', continue: 'Continue', loginRequired: 'Log in first to continue',
  photosFailed: 'House saved, but the photos could not be uploaded', perMonth: 'per month', yourHouse: 'This is your house',
  descPlaceholder: 'Short description (water, electricity, transport...)', rentPlaceholder: 'Rent per month (Tsh)',
  inbox: 'Inbox', admin: 'Admin', adminDashboard: 'Admin dashboard', adminOnly: 'This page is for admins only',
  overview: 'Overview', listings: 'Listings', users: 'Users', searchUsers: 'Search users',
  statUsers: 'Users', statOwners: 'Owners', statClients: 'Tenants', statHouses: 'All houses', statAvailable: 'Available',
  statPending: 'Pending', statRented: 'Rented', statHidden: 'Hidden', statInquiries: 'Inquiries sent', statSaved: 'Saved houses',
  st_PENDING: 'Pending', st_AVAILABLE: 'Available', st_RENTED: 'Rented', st_HIDDEN: 'Hidden',
  role_ADMIN: 'Admin', role_OWNER: 'Owner', role_CLIENT: 'Tenant', owner: 'Owner', housesCount: 'Houses',
  noInquiries: 'No messages yet', chAPP: 'Message', chCALL: 'Called', chWHATSAPP: 'Used WhatsApp', emailAction: 'Email',
  view: 'View', youLabel: 'You',
  minPrice: 'Min price', maxPrice: 'Max price', requestBooking: 'Request booking', bookingSent: 'Your request was sent to the owner',
  bookings: 'Booking requests', moveInDate: 'Move-in date', receivedRequests: 'Requests received', myRequests: 'My requests',
  noBookings: 'No requests yet', approve: 'Approve', reject: 'Reject', cancelRequest: 'Cancel request', confirmAction: 'Are you sure?',
  bk_PENDING: 'Waiting', bk_APPROVED: 'Approved', bk_REJECTED: 'Rejected', bk_CANCELLED: 'Cancelled',
  heroTitle: 'Find your home.', heroSub: 'Rooms, apartments and houses across Tanzania.', monthlyRental: 'Monthly', shortStay: 'Short stay',
  perNight: 'per night', nightPlaceholder: 'Price per night (Tsh)', checkIn: 'Check-in', checkOut: 'Check-out', filters: 'Filters',
  ban: 'Ban', unban: 'Lift ban', banReason: 'Why are you banning this listing?', st_BANNED: 'Banned',
  privacy: 'Privacy Policy', agreePrivacy: 'I am 18 or older, and I have read and accept the',
  rentAndLeases: 'Rent and leases', newLease: 'Add lease', chooseHouse: 'Choose a house', chooseTenant: 'Choose a tenant',
  tenantHelp: 'Shows people who sent you a message or request about this house.', startDate: 'Start date', endDate: 'End date',
  noLeases: 'No leases yet', myRent: 'My rent', ended: 'Ended', owed: 'Owed', allPaid: 'Nothing owed', payments: 'Payments',
  paid: 'Paid', partPaid: 'Part paid', unpaid: 'Not paid', receipt: 'Receipt', deletePayment: 'Delete payment',
  forMonth: 'For month', amount: 'Amount', method: 'Payment method', paidOn: 'Paid on', note: 'Note (optional)',
  recordPayment: 'Record payment', endLease: 'End lease', print: 'Print', pm_MOBILE: 'Mobile money', pm_CASH: 'Cash', pm_BANK: 'Bank',
  chatSend: 'Message', messageOwner: 'Chat with owner', typeMessage: 'Write a message', noMessages: 'No conversations yet',
  contactRequests: 'Contact requests', aboutHouse: 'About this house',
  rentDue: 'Rent you owe', rentSoon: 'Next month’s rent is due soon', reportListing: 'Report this listing', reportSent: 'Thank you. The admin will check it.',
  rp_FRAUD: 'Fraud or scam', rp_WRONG_INFO: 'Wrong information', rp_TAKEN: 'Already rented', rp_OTHER: 'Other', reports: 'Listing reports',
  noReports: 'No reports', dismiss: 'Dismiss', verifiedOwner: 'Verified owner', verify: 'Verify', unverify: 'Remove badge',
  repairs: 'Repairs', reportProblem: 'Report a problem', problemTitle: 'What is wrong?', noRepairs: 'No repair requests',
  mt_OPEN: 'New', mt_IN_PROGRESS: 'In progress', mt_DONE: 'Done', nearMe: 'Near me', noLocation: 'Could not get your location',
  deleteAccount: 'Delete my account', deleteWarning: 'Your account, houses, photos and messages will be permanently deleted. Enter your password to confirm.',
  region: 'Region', allRegions: 'All regions', allAreas: 'All areas', editHouse: 'Edit house', saveChanges: 'Save changes',
  deleteHouse: 'Delete house', confirmDeleteHouse: 'Are you sure you want to delete this house? This cannot be undone.',
  markRented: 'Mark as rented', markAvailable: 'Mark as available', close: 'Close', previous: 'Previous', next: 'Next',
  managePhotos: 'House photos', deletePhoto: 'Delete photo', confirmDeletePhoto: 'Are you sure you want to delete this photo?',
  maxPhotos: 'A house can have at most 8 photos', photoTooBig: 'Each photo must be under 5 MB',
};

const dicts: Record<'sw' | 'en', Dict> = { sw, en };
export type Lang = 'sw' | 'en';
export type Key = keyof Dict;

interface LangCtx { lang: Lang; setLang: (l: Lang) => void; t: (k: Key) => string }
const Ctx = createContext<LangCtx>({ lang: 'sw', setLang: () => {}, t: (k) => k });

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>('sw');
  useEffect(() => {
    const saved = localStorage.getItem('taggi-lang');
    if (saved === 'sw' || saved === 'en') setLangState(saved);
  }, []);
  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    localStorage.setItem('taggi-lang', l);
    document.documentElement.lang = l;
  }, []);
  const t = useCallback((k: Key) => dicts[lang][k], [lang]);
  return <Ctx.Provider value={{ lang, setLang, t }}>{children}</Ctx.Provider>;
}

export const useLang = () => useContext(Ctx);
