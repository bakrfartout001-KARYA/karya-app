import { useState, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js';
import { 
  LayoutDashboard, Car, Calendar as CalendarIcon, Users, FileText, 
  Plus, LogOut, KeyRound, Activity, CheckCircle2,
  Wrench, X, ChevronLeft, ChevronRight, Clock, CheckCircle, XCircle,
  MessageCircle, Download
} from 'lucide-react';
import { useTranslation } from './i18n/translations';
import { generateContractPDF } from './pdfContract';

const supabaseUrl = 'https://wrgrxskglmrczvbeazhg.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndyZ3J4c2tnbG1yY3p2YmVhemhnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzg0NDA3MzksImV4cCI6MjA5NDAxNjczOX0._T-vZBgscpX0lagtfBHtsuWhz_XUGBL3iYlc_TIN9Cc';
const supabase = createClient(supabaseUrl, supabaseKey);

// ==================== WhatsApp Helper Functions ====================

function cleanPhone(phone) {
  let cleaned = phone.replace(/\D/g, '');
  if (cleaned.startsWith('0')) {
    cleaned = '212' + cleaned.substring(1);
  } else if (!cleaned.startsWith('212') && cleaned.length === 9) {
    cleaned = '212' + cleaned;
  }
  return cleaned;
}

function sendWhatsApp(phone, message) {
  const cleanedPhone = cleanPhone(phone);
  const encodedMessage = encodeURIComponent(message);
  const url = `https://wa.me/${cleanedPhone}?text=${encodedMessage}`;
  window.open(url, '_blank');
}

function getBookingMessage(booking, agency, lang) {
  const car = booking.cars;
  const client = booking.clients;
  
  const messages = {
    darija: `السلام عليكم ${client?.name} 👋

شكراً ليك على ثقتك ف *${agency.name}* 🌟

ها تفاصيل الحجز ديالك:
🚗 السيارة: ${car?.name} (${car?.plate})
📅 من: ${booking.start_date}
📅 حتى: ${booking.end_date}
⏱️ ${booking.total_days} أيام
💰 المجموع: *${booking.total_amount} درهم*

إيلا كاين شي حاجة، نتسناو رسالتك 😊

${agency.name}`,

    arabic: `السلام عليكم ${client?.name} 👋

شكراً لثقتكم بـ *${agency.name}* 🌟

تفاصيل الحجز:
🚗 السيارة: ${car?.name} (${car?.plate})
📅 من: ${booking.start_date}
📅 إلى: ${booking.end_date}
⏱️ ${booking.total_days} يوم
💰 المجموع: *${booking.total_amount} درهم*

نحن في خدمتكم لأي استفسار 😊

${agency.name}`,

    french: `Bonjour ${client?.name} 👋

Merci pour votre confiance en *${agency.name}* 🌟

Détails de votre réservation:
🚗 Véhicule: ${car?.name} (${car?.plate})
📅 Du: ${booking.start_date}
📅 Au: ${booking.end_date}
⏱️ ${booking.total_days} jour(s)
💰 Total: *${booking.total_amount} DH*

Nous restons à votre disposition 😊

${agency.name}`
  };
  
  return messages[lang] || messages.darija;
}

function getReminderMessage(booking, agency, lang) {
  const car = booking.cars;
  const client = booking.clients;
  
  const messages = {
    darija: `السلام عليكم ${client?.name} 👋

تذكير من *${agency.name}*:

🚗 ${car?.name} (${car?.plate})
📅 من ${booking.start_date} حتى ${booking.end_date}

واش كل شي مزيان؟ 😊
نتسناوك!`,

    arabic: `السلام عليكم ${client?.name} 👋

تذكير من *${agency.name}*:

🚗 ${car?.name} (${car?.plate})
📅 من ${booking.start_date} إلى ${booking.end_date}

نحن في انتظاركم 😊`,

    french: `Bonjour ${client?.name} 👋

Rappel de *${agency.name}*:

🚗 ${car?.name} (${car?.plate})
📅 Du ${booking.start_date} au ${booking.end_date}

À très bientôt! 😊`
  };
  
  return messages[lang] || messages.darija;
}

function getClientGreeting(client, agency, lang) {
  const messages = {
    darija: `السلام عليكم ${client?.name} 👋

أنا من *${agency.name}*.
كيفاش نقدر نخدمك؟ 😊`,

    arabic: `السلام عليكم ${client?.name} 👋

أنا من *${agency.name}*.
كيف يمكنني مساعدتكم؟ 😊`,

    french: `Bonjour ${client?.name} 👋

Je suis de *${agency.name}*.
Comment puis-je vous aider? 😊`
  };
  
  return messages[lang] || messages.darija;
}

// ==================== App ====================
export default function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const { t, lang, changeLang } = useTranslation();

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      setLoading(false);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });
    return () => subscription.unsubscribe();
  }, []);

  if (loading) {
    return <div className="min-h-screen bg-stone-50 flex items-center justify-center"><div>{t('loading')}</div></div>;
  }

  return user 
    ? <Dashboard user={user} t={t} lang={lang} changeLang={changeLang} /> 
    : <AuthPage t={t} lang={lang} changeLang={changeLang} />;
}

// ==================== AuthPage ====================
function AuthPage({ t, lang, changeLang }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [agencyName, setAgencyName] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [isLogin, setIsLogin] = useState(true);

  const handleSignUp = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');
    try {
      const { data: signUpData, error: signUpError } = await supabase.auth.signUp({ email, password });
      if (signUpError) throw signUpError;
      
      const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({ email, password });
      if (signInError) throw signInError;

      const { error: agencyError } = await supabase
        .from('agencies')
        .insert([{ user_id: signInData.user.id, name: agencyName, email: email }])
        .select()
        .single();
      if (agencyError) throw agencyError;
      setMessage('✅ ' + t('success_register'));
    } catch (error) {
      setMessage('❌ ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSignIn = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
    } catch (error) {
      setMessage('❌ ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-stone-50 to-amber-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl p-8 max-w-md w-full">
        <div className="flex justify-end mb-4">
          <div className="flex gap-1 bg-stone-100 rounded-lg p-1">
            <button onClick={() => changeLang('darija')} className={`px-2 py-1 text-xs rounded-md ${lang === 'darija' ? 'bg-amber-500 text-stone-900 font-bold' : 'text-stone-600'}`}>🇲🇦</button>
            <button onClick={() => changeLang('arabic')} className={`px-2 py-1 text-xs rounded-md ${lang === 'arabic' ? 'bg-amber-500 text-stone-900 font-bold' : 'text-stone-600'}`}>🇸🇦</button>
            <button onClick={() => changeLang('french')} className={`px-2 py-1 text-xs rounded-md ${lang === 'french' ? 'bg-amber-500 text-stone-900 font-bold' : 'text-stone-600'}`}>🇫🇷</button>
          </div>
        </div>

        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-gradient-to-br from-amber-500 to-rose-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <KeyRound className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-stone-900">{t('app_name')}</h1>
          <p className="text-stone-600 mt-2">{isLogin ? t('login_subtitle') : t('register_subtitle')}</p>
        </div>

        <form onSubmit={isLogin ? handleSignIn : handleSignUp} className="space-y-4">
          {!isLogin && (
            <input type="text" value={agencyName} onChange={(e) => setAgencyName(e.target.value)} required placeholder={t('agency_name_placeholder')} className="w-full px-4 py-3 border border-stone-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500" />
          )}
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder={t('email_placeholder')} className="w-full px-4 py-3 border border-stone-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500" />
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} placeholder={t('password_placeholder')} className="w-full px-4 py-3 border border-stone-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500" />
          <button type="submit" disabled={loading} className="w-full bg-gradient-to-r from-amber-500 to-rose-600 text-white font-bold py-3 rounded-xl disabled:opacity-50">
            {loading ? t('please_wait') : (isLogin ? t('login') : t('register'))}
          </button>
        </form>

        {message && (
          <div className={`mt-4 p-3 rounded-xl text-sm text-center ${message.startsWith('✅') ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-800'}`}>
            {message}
          </div>
        )}

        <div className="mt-6 text-center">
          <button onClick={() => { setIsLogin(!isLogin); setMessage(''); }} className="text-amber-700 hover:text-amber-800 text-sm font-medium">
            {isLogin ? t('no_account') : t('have_account')}
          </button>
        </div>
      </div>
    </div>
  );
}

// ==================== Dashboard ====================
function Dashboard({ user, t, lang, changeLang }) {
  const [view, setView] = useState('dashboard');
  const [agency, setAgency] = useState(null);
  const [cars, setCars] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [clients, setClients] = useState([]);
  const [showAddCar, setShowAddCar] = useState(false);
  const [showAddBooking, setShowAddBooking] = useState(false);
  const [loadingData, setLoadingData] = useState(true);

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    setLoadingData(true);
    const { data: agencyData } = await supabase.from('agencies').select('*').eq('user_id', user.id).maybeSingle();
    setAgency(agencyData);
    if (agencyData) {
      const [carsRes, bookingsRes, clientsRes] = await Promise.all([
        supabase.from('cars').select('*').eq('agency_id', agencyData.id).order('created_at', { ascending: false }),
        supabase.from('bookings').select('*, cars(name, plate), clients(name, phone)').eq('agency_id', agencyData.id).order('start_date', { ascending: false }),
        supabase.from('clients').select('*').eq('agency_id', agencyData.id).order('created_at', { ascending: false }),
      ]);
      setCars(carsRes.data || []);
      setBookings(bookingsRes.data || []);
      setClients(clientsRes.data || []);
    }
    setLoadingData(false);
  };

  const handleSignOut = async () => { await supabase.auth.signOut(); };

  if (loadingData) {
    return <div className="min-h-screen bg-stone-50 flex items-center justify-center"><div>{t('loading')}</div></div>;
  }

  if (!agency) {
    return (
      <div className="min-h-screen bg-stone-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-lg p-8 max-w-md w-full text-center">
          <div className="text-5xl mb-3">⚠️</div>
          <h2 className="text-xl font-bold text-stone-900 mb-2">{t('agency_missing')}</h2>
          <p className="text-stone-700 mb-6">{t('agency_create_msg')}</p>
          <CreateAgencyButton user={user} onCreated={loadData} t={t} />
          <button onClick={handleSignOut} className="w-full mt-3 bg-stone-200 hover:bg-stone-300 text-stone-700 py-2 rounded-xl">
            {t('logout')}
          </button>
        </div>
      </div>
    );
  }

  const availableCars = cars.filter(c => c.status === 'available').length;
  const rentedCars = cars.filter(c => c.status === 'rented').length;
  const maintenanceCars = cars.filter(c => c.status === 'maintenance').length;
  const activeBookings = bookings.filter(b => b.status === 'confirmed' || b.status === 'pending').length;
  const isRTL = lang !== 'french';

  return (
    <div className={`min-h-screen bg-stone-50 flex ${isRTL ? '' : 'flex-row-reverse'}`}>
      <aside className={`w-64 bg-stone-900 text-stone-100 flex flex-col fixed h-screen ${isRTL ? 'right-0' : 'left-0'}`}>
        <div className="p-6 border-b border-stone-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 to-rose-600 flex items-center justify-center">
              <KeyRound className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="font-bold text-lg">{t('app_name')}</div>
              <div className="text-xs text-stone-400">{t('app_subtitle')}</div>
            </div>
          </div>
          <div className="mt-4 flex gap-1 bg-stone-800 rounded-lg p-1">
            <button onClick={() => changeLang('darija')} className={`flex-1 px-2 py-1 text-xs rounded-md ${lang === 'darija' ? 'bg-amber-500 text-stone-900 font-bold' : 'text-stone-300'}`}>🇲🇦</button>
            <button onClick={() => changeLang('arabic')} className={`flex-1 px-2 py-1 text-xs rounded-md ${lang === 'arabic' ? 'bg-amber-500 text-stone-900 font-bold' : 'text-stone-300'}`}>🇸🇦</button>
            <button onClick={() => changeLang('french')} className={`flex-1 px-2 py-1 text-xs rounded-md ${lang === 'french' ? 'bg-amber-500 text-stone-900 font-bold' : 'text-stone-300'}`}>🇫🇷</button>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1">
          <NavButton icon={LayoutDashboard} label={t('dashboard')} active={view === 'dashboard'} onClick={() => setView('dashboard')} />
          <NavButton icon={Car} label={t('fleet')} active={view === 'fleet'} onClick={() => setView('fleet')} badge={cars.length} />
          <NavButton icon={CalendarIcon} label={t('bookings')} active={view === 'bookings'} onClick={() => setView('bookings')} badge={activeBookings} />
          <NavButton icon={Users} label={t('clients')} active={view === 'clients'} onClick={() => setView('clients')} badge={clients.length} />
        </nav>

        <div className="p-4 border-t border-stone-800">
          <div className="mb-3">
            <div className="text-sm font-medium truncate">{agency?.name}</div>
            <div className="text-xs text-stone-400 truncate">{user.email}</div>
          </div>
          <button onClick={handleSignOut} className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-sm bg-stone-800 hover:bg-stone-700 text-stone-300">
            <LogOut className="w-4 h-4" /> {t('logout')}
          </button>
        </div>
      </aside>

      <main className={`flex-1 p-8 ${isRTL ? 'mr-64' : 'ml-64'}`}>
        {view === 'dashboard' && <DashboardView agency={agency} cars={cars} bookings={bookings} clients={clients} t={t} isRTL={isRTL} availableCars={availableCars} rentedCars={rentedCars} maintenanceCars={maintenanceCars} setView={setView} setShowAddCar={setShowAddCar} />}
        {view === 'fleet' && <FleetView cars={cars} agency={agency} onUpdate={loadData} showAdd={showAddCar} setShowAdd={setShowAddCar} t={t} />}
        {view === 'bookings' && <BookingsView bookings={bookings} cars={cars} clients={clients} agency={agency} onUpdate={loadData} showAdd={showAddBooking} setShowAdd={setShowAddBooking} t={t} lang={lang} />}
        {view === 'clients' && <ClientsView clients={clients} agency={agency} onUpdate={loadData} t={t} lang={lang} />}
      </main>
    </div>
  );
}

// ==================== NavButton ====================
function NavButton({ icon: Icon, label, active, onClick, badge }) {
  return (
    <button onClick={onClick} className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition ${active ? 'bg-amber-500 text-stone-900' : 'text-stone-300 hover:bg-stone-800'}`}>
      <div className="flex items-center gap-3">
        <Icon className="w-4 h-4" />
        {label}
      </div>
      {badge !== undefined && badge > 0 && (
        <span className={`text-xs px-1.5 py-0.5 rounded-md ${active ? 'bg-stone-900 text-amber-400' : 'bg-stone-700 text-stone-300'}`}>{badge}</span>
      )}
    </button>
  );
}

// ==================== Dashboard View ====================
function DashboardView({ agency, cars, bookings, clients, t, isRTL, availableCars, rentedCars, maintenanceCars, setView, setShowAddCar }) {
  const today = new Date().toISOString().split('T')[0];
  const todayBookings = bookings.filter(b => b.start_date === today || b.end_date === today);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-stone-900">{t('hello')}, {agency?.name}</h1>
        <p className="text-stone-600 mt-1">{t('overview')}</p>
      </div>

      <div className="grid grid-cols-4 gap-4">
        <KPICard icon={Car} label={t('total_cars')} value={cars.length} color="blue" />
        <KPICard icon={CheckCircle2} label={t('available')} value={availableCars} color="emerald" />
        <KPICard icon={Activity} label={t('rented')} value={rentedCars} color="amber" />
        <KPICard icon={Users} label={t('clients')} value={clients.length} color="rose" />
      </div>

      {cars.length === 0 && (
        <div className="bg-gradient-to-br from-amber-50 to-rose-50 border border-amber-200 rounded-2xl p-8 text-center">
          <div className="text-5xl mb-3">🚗</div>
          <h2 className="text-2xl font-bold text-stone-900 mb-2">{t('empty_fleet_title')}</h2>
          <p className="text-stone-600 mb-4">{t('empty_fleet_text')}</p>
          <button onClick={() => { setView('fleet'); setShowAddCar(true); }} className="bg-stone-900 hover:bg-stone-800 text-white font-semibold px-6 py-3 rounded-xl">
            {t('add_first_car')}
          </button>
        </div>
      )}

      {todayBookings.length > 0 && (
        <div className="bg-white rounded-2xl p-6 border border-stone-200">
          <h3 className="font-bold text-stone-900 mb-4">{t('today_bookings')} ({todayBookings.length})</h3>
          <div className="space-y-2">
            {todayBookings.map(b => (
              <div key={b.id} className="flex items-center justify-between p-3 rounded-lg bg-amber-50 border border-amber-100">
                <div className="flex items-center gap-3">
                  <CalendarIcon className="w-5 h-5 text-amber-600" />
                  <div>
                    <div className="font-medium text-stone-900">{b.cars?.name} - {b.clients?.name}</div>
                    <div className="text-xs text-stone-500">{b.start_date} → {b.end_date}</div>
                  </div>
                </div>
                <div className={isRTL ? 'text-left' : 'text-right'}>
                  <div className="font-bold text-stone-900">{b.total_amount} {t('daily_rate_short')}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ==================== Bookings View ====================
function BookingsView({ bookings, cars, clients, agency, onUpdate, showAdd, setShowAdd, t, lang }) {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [viewMode, setViewMode] = useState('calendar');
  const [selectedDay, setSelectedDay] = useState(null);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const monthNames = {
    darija: ['يناير', 'فبراير', 'مارس', 'أبريل', 'ماي', 'يونيو', 'يوليوز', 'غشت', 'شتنبر', 'أكتوبر', 'نونبر', 'دجنبر'],
    arabic: ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'],
    french: ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre']
  };

  const dayNames = {
    darija: ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'],
    arabic: ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'],
    french: ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam']
  };

  const getBookingsForDay = (day) => {
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    return bookings.filter(b => b.start_date <= dateStr && b.end_date >= dateStr);
  };

  const prevMonth = () => setCurrentDate(new Date(year, month - 1, 1));
  const nextMonth = () => setCurrentDate(new Date(year, month + 1, 1));

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-stone-900">{t('bookings')}</h1>
          <p className="text-stone-600 mt-1">{bookings.length} {t('total_bookings')}</p>
        </div>
        <div className="flex gap-2">
          <div className="flex bg-stone-100 rounded-lg p-1">
            <button onClick={() => setViewMode('calendar')} className={`px-3 py-1 text-sm rounded-md ${viewMode === 'calendar' ? 'bg-white shadow' : 'text-stone-600'}`}>
              {t('calendar_view')}
            </button>
            <button onClick={() => setViewMode('list')} className={`px-3 py-1 text-sm rounded-md ${viewMode === 'list' ? 'bg-white shadow' : 'text-stone-600'}`}>
              {t('list_view')}
            </button>
          </div>
          <button onClick={() => setShowAdd(true)} className="bg-amber-500 hover:bg-amber-600 text-stone-900 font-semibold px-4 py-2 rounded-lg flex items-center gap-2">
            <Plus className="w-4 h-4" /> {t('new_booking')}
          </button>
        </div>
      </div>

      {viewMode === 'calendar' && (
        <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden">
          <div className="flex items-center justify-between p-4 border-b border-stone-200">
            <button onClick={prevMonth} className="p-2 hover:bg-stone-100 rounded-lg"><ChevronRight className="w-5 h-5" /></button>
            <h3 className="text-xl font-bold">{monthNames[lang][month]} {year}</h3>
            <button onClick={nextMonth} className="p-2 hover:bg-stone-100 rounded-lg"><ChevronLeft className="w-5 h-5" /></button>
          </div>
          <div className="grid grid-cols-7 border-b border-stone-200">
            {dayNames[lang].map(day => (
              <div key={day} className="p-2 text-center text-xs font-medium text-stone-500 bg-stone-50">{day}</div>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {Array(firstDay).fill(null).map((_, i) => (
              <div key={`empty-${i}`} className="h-24 border-b border-r border-stone-100" />
            ))}
            {Array(daysInMonth).fill(null).map((_, i) => {
              const day = i + 1;
              const dayBookings = getBookingsForDay(day);
              const isToday = new Date().toDateString() === new Date(year, month, day).toDateString();
              return (
                <div 
                  key={day} 
                  onClick={() => setSelectedDay({ day, bookings: dayBookings })}
                  className={`h-24 border-b border-r border-stone-100 p-1 cursor-pointer hover:bg-amber-50 ${isToday ? 'bg-amber-50' : ''}`}
                >
                  <div className={`text-xs font-medium mb-1 ${isToday ? 'text-amber-600 font-bold' : 'text-stone-700'}`}>{day}</div>
                  {dayBookings.slice(0, 2).map(b => (
                    <div key={b.id} className={`text-xs px-1 py-0.5 rounded mb-0.5 truncate ${
                      b.status === 'confirmed' ? 'bg-emerald-100 text-emerald-700' :
                      b.status === 'pending' ? 'bg-amber-100 text-amber-700' :
                      'bg-rose-100 text-rose-700'
                    }`}>
                      {b.cars?.name || '...'}
                    </div>
                  ))}
                  {dayBookings.length > 2 && (
                    <div className="text-xs text-stone-500">+{dayBookings.length - 2}</div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {viewMode === 'list' && (
        <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden">
          {bookings.length === 0 ? (
            <div className="p-12 text-center">
              <CalendarIcon className="w-12 h-12 mx-auto text-stone-300 mb-3" />
              <p className="text-stone-500">{t('no_bookings')}</p>
            </div>
          ) : (
            <table className="w-full">
              <thead className="bg-stone-50 border-b border-stone-200">
                <tr>
                  <th className="px-4 py-3 text-start text-xs font-medium text-stone-600">{t('car')}</th>
                  <th className="px-4 py-3 text-start text-xs font-medium text-stone-600">{t('client')}</th>
                  <th className="px-4 py-3 text-start text-xs font-medium text-stone-600">{t('start_date')}</th>
                  <th className="px-4 py-3 text-start text-xs font-medium text-stone-600">{t('end_date')}</th>
                  <th className="px-4 py-3 text-start text-xs font-medium text-stone-600">{t('total')}</th>
                  <th className="px-4 py-3 text-start text-xs font-medium text-stone-600">{t('status')}</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody>
                {bookings.map(b => (
                  <BookingRow key={b.id} booking={b} onUpdate={onUpdate} t={t} lang={lang} agency={agency} />
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {selectedDay && (
        <div onClick={() => setSelectedDay(null)} className="fixed inset-0 bg-stone-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div onClick={e => e.stopPropagation()} className="bg-white rounded-2xl w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold">{selectedDay.day} {monthNames[lang][month]} {year}</h3>
              <button onClick={() => setSelectedDay(null)}><X className="w-5 h-5" /></button>
            </div>
            {selectedDay.bookings.length === 0 ? (
              <p className="text-stone-500 text-center py-4">{t('no_bookings_day')}</p>
            ) : (
              <div className="space-y-2">
                {selectedDay.bookings.map(b => (
                  <div key={b.id} className="p-3 border border-stone-200 rounded-lg">
                    <div className="font-medium">{b.cars?.name}</div>
                    <div className="text-sm text-stone-600">{b.clients?.name} - {b.clients?.phone}</div>
                    <div className="text-xs text-stone-500 mt-1">{b.start_date} → {b.end_date}</div>
                    <div className="text-sm font-bold text-amber-600 mt-1">{b.total_amount} {t('daily_rate_short')}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {showAdd && <AddBookingModal cars={cars} clients={clients} agency={agency} onClose={() => setShowAdd(false)} onAdded={() => { onUpdate(); setShowAdd(false); }} t={t} lang={lang} />}
    </div>
  );
}

// ==================== Booking Row ====================
function BookingRow({ booking, onUpdate, t, lang, agency }) {
  const updateStatus = async (newStatus) => {
    await supabase.from('bookings').update({ status: newStatus }).eq('id', booking.id);
    onUpdate();
  };

  const handleDelete = async () => {
    if (!confirm(t('delete_confirm'))) return;
    await supabase.from('bookings').delete().eq('id', booking.id);
    onUpdate();
  };

  return (
    <tr className="border-b border-stone-100 hover:bg-stone-50">
      <td className="px-4 py-3 text-sm">
        <div className="font-medium">{booking.cars?.name}</div>
        <div className="text-xs text-stone-500">{booking.cars?.plate}</div>
      </td>
      <td className="px-4 py-3 text-sm">
        <div className="font-medium">{booking.clients?.name}</div>
        <div className="text-xs text-stone-500">{booking.clients?.phone}</div>
      </td>
      <td className="px-4 py-3 text-sm">{booking.start_date}</td>
      <td className="px-4 py-3 text-sm">{booking.end_date}</td>
      <td className="px-4 py-3 text-sm font-bold">{booking.total_amount} {t('daily_rate_short')}</td>
      <td className="px-4 py-3">
        <span className={`text-xs px-2 py-1 rounded-full ${
          booking.status === 'confirmed' ? 'bg-emerald-100 text-emerald-700' :
          booking.status === 'pending' ? 'bg-amber-100 text-amber-700' :
          'bg-rose-100 text-rose-700'
        }`}>
          {booking.status === 'confirmed' ? t('confirmed') : booking.status === 'pending' ? t('pending') : t('cancelled')}
        </span>
      </td>
      <td className="px-4 py-3">
        <div className="flex gap-1">
          {booking.clients?.phone && (
            <button 
              onClick={() => {
                const message = getReminderMessage(booking, agency, lang);
                sendWhatsApp(booking.clients.phone, message);
              }} 
              className="p-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-lg" 
              title="WhatsApp"
            >
              <MessageCircle className="w-4 h-4" />
            </button>
          )}
          <button 
            onClick={() => generateContractPDF(booking, agency, lang)} 
            className="p-1.5 bg-amber-50 hover:bg-amber-100 text-amber-700 rounded-lg" 
            title="PDF"
          >
            <Download className="w-4 h-4" />
          </button>
          {booking.status === 'pending' && (
            <button onClick={() => updateStatus('confirmed')} className="p-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg" title={t('confirm')}>
              <CheckCircle className="w-4 h-4" />
            </button>
          )}
          {booking.status !== 'cancelled' && (
            <button onClick={() => updateStatus('cancelled')} className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-lg" title={t('cancel')}>
              <XCircle className="w-4 h-4" />
            </button>
          )}
          <button onClick={handleDelete} className="p-1.5 bg-stone-50 hover:bg-stone-100 text-stone-600 rounded-lg" title={t('delete')}>
            <X className="w-4 h-4" />
          </button>
        </div>
      </td>
    </tr>
  );
}

// ==================== Add Booking Modal ====================
function AddBookingModal({ cars, clients, agency, onClose, onAdded, t, lang }) {
  const [carId, setCarId] = useState('');
  const [clientId, setClientId] = useState('');
  const [newClient, setNewClient] = useState({ name: '', phone: '' });
  const [useNewClient, setUseNewClient] = useState(false);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [loading, setLoading] = useState(false);

  const selectedCar = cars.find(c => c.id === carId);
  const days = startDate && endDate 
    ? Math.max(1, Math.ceil((new Date(endDate) - new Date(startDate)) / (1000 * 60 * 60 * 24)))
    : 0;
  const total = selectedCar && days ? selectedCar.daily_rate * days : 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      let finalClientId = clientId;
      let clientData = null;

      if (useNewClient) {
        if (!newClient.name || !newClient.phone) {
          alert('Fill client info');
          setLoading(false);
          return;
        }
        const { data: cData, error: clientError } = await supabase
          .from('clients')
          .insert([{ ...newClient, agency_id: agency.id }])
          .select()
          .single();
        if (clientError) throw clientError;
        finalClientId = cData.id;
        clientData = cData;
      } else {
        const { data: cData } = await supabase
          .from('clients')
          .select('*')
          .eq('id', clientId)
          .single();
        clientData = cData;
      }

      const { data: bookingData, error } = await supabase.from('bookings').insert([{
        agency_id: agency.id,
        car_id: carId,
        client_id: finalClientId,
        start_date: startDate,
        end_date: endDate,
        total_days: days,
        total_amount: total,
        status: 'pending'
      }]).select().single();
      
      if (error) throw error;

      if (clientData?.phone && confirm('✅ تسجل الحجز! واش تسيفط التفاصيل للزبون عبر WhatsApp؟')) {
        const fullBooking = {
          ...bookingData,
          cars: selectedCar,
          clients: clientData
        };
        const message = getBookingMessage(fullBooking, agency, lang);
        sendWhatsApp(clientData.phone, message);
      }

      onAdded();
    } catch (error) {
      alert('Error: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-stone-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-5">
          <h3 className="text-xl font-bold text-stone-900">{t('new_booking')}</h3>
          <button onClick={onClose}><X className="w-5 h-5" /></button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-sm font-medium mb-1">{t('car')}</label>
            <select value={carId} onChange={e => setCarId(e.target.value)} required className="w-full px-3 py-2 border rounded-lg bg-white">
              <option value="">{t('select_car')}</option>
              {cars.filter(c => c.status === 'available').map(c => (
                <option key={c.id} value={c.id}>{c.name} ({c.plate}) - {c.daily_rate} {t('daily_rate_short')}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">{t('client')}</label>
            <div className="flex gap-2 mb-2">
              <button type="button" onClick={() => setUseNewClient(false)} className={`flex-1 px-3 py-2 text-sm rounded-lg ${!useNewClient ? 'bg-amber-500 text-stone-900 font-bold' : 'bg-stone-100'}`}>
                {t('existing_client')}
              </button>
              <button type="button" onClick={() => setUseNewClient(true)} className={`flex-1 px-3 py-2 text-sm rounded-lg ${useNewClient ? 'bg-amber-500 text-stone-900 font-bold' : 'bg-stone-100'}`}>
                {t('new_client')}
              </button>
            </div>

            {!useNewClient ? (
              <select value={clientId} onChange={e => setClientId(e.target.value)} required={!useNewClient} className="w-full px-3 py-2 border rounded-lg bg-white">
                <option value="">{t('select_client')}</option>
                {clients.map(c => (
                  <option key={c.id} value={c.id}>{c.name} - {c.phone}</option>
                ))}
              </select>
            ) : (
              <div className="space-y-2">
                <input type="text" value={newClient.name} onChange={e => setNewClient({...newClient, name: e.target.value})} placeholder={t('client_name')} className="w-full px-3 py-2 border rounded-lg" />
                <input type="text" value={newClient.phone} onChange={e => setNewClient({...newClient, phone: e.target.value})} placeholder={t('phone')} className="w-full px-3 py-2 border rounded-lg" />
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium mb-1">{t('start_date')}</label>
              <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} required className="w-full px-3 py-2 border rounded-lg" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">{t('end_date')}</label>
              <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} required min={startDate} className="w-full px-3 py-2 border rounded-lg" />
            </div>
          </div>

          {total > 0 && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
              <div className="flex justify-between text-sm">
                <span>{t('days')}:</span>
                <span className="font-bold">{days}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span>{t('daily_rate')}:</span>
                <span className="font-bold">{selectedCar?.daily_rate} {t('daily_rate_short')}</span>
              </div>
              <div className="flex justify-between text-lg font-bold text-amber-700 pt-2 border-t border-amber-200 mt-2">
                <span>{t('total')}:</span>
                <span>{total} {t('daily_rate_short')}</span>
              </div>
            </div>
          )}

          <div className="flex gap-2 pt-2">
            <button type="button" onClick={onClose} className="flex-1 py-2 bg-stone-100 rounded-lg">{t('cancel')}</button>
            <button type="submit" disabled={loading} className="flex-1 py-2 bg-amber-500 text-stone-900 font-bold rounded-lg disabled:opacity-50">
              {loading ? t('please_wait') : t('confirm_booking')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ==================== Clients View ====================
function ClientsView({ clients, agency, onUpdate, t, lang }) {
  const [showAdd, setShowAdd] = useState(false);

  const handleDelete = async (id) => {
    if (!confirm(t('delete_confirm'))) return;
    await supabase.from('clients').delete().eq('id', id);
    onUpdate();
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-stone-900">{t('clients')}</h1>
          <p className="text-stone-600 mt-1">{clients.length} {t('clients')}</p>
        </div>
        <button onClick={() => setShowAdd(true)} className="bg-amber-500 hover:bg-amber-600 text-stone-900 font-semibold px-4 py-2 rounded-lg flex items-center gap-2">
          <Plus className="w-4 h-4" /> {t('add_client')}
        </button>
      </div>

      {clients.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-stone-200">
          <Users className="w-12 h-12 mx-auto text-stone-300 mb-3" />
          <p className="text-stone-500">{t('no_clients')}</p>
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-4">
          {clients.map(c => (
            <div key={c.id} className="bg-white rounded-2xl border border-stone-200 p-4">
              <div className="flex items-start justify-between mb-2">
                <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center font-bold text-amber-700">
                  {c.name?.[0]?.toUpperCase()}
                </div>
                <div className="flex gap-1">
                  <button 
                    onClick={() => {
                      const message = getClientGreeting(c, agency, lang);
                      sendWhatsApp(c.phone, message);
                    }} 
                    className="p-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-lg" 
                    title="WhatsApp"
                  >
                    <MessageCircle className="w-4 h-4" />
                  </button>
                  <button onClick={() => handleDelete(c.id)} className="text-rose-600 hover:bg-rose-50 p-1 rounded">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <h4 className="font-bold text-stone-900">{c.name}</h4>
              <div className="text-sm text-stone-600 mt-1">📞 {c.phone}</div>
              {c.email && <div className="text-xs text-stone-500 mt-1">✉️ {c.email}</div>}
              {c.cin && <div className="text-xs text-stone-500 mt-1">🆔 {c.cin}</div>}
            </div>
          ))}
        </div>
      )}

      {showAdd && <AddClientModal agency={agency} onClose={() => setShowAdd(false)} onAdded={() => { onUpdate(); setShowAdd(false); }} t={t} />}
    </div>
  );
}

// ==================== Add Client Modal ====================
function AddClientModal({ agency, onClose, onAdded, t }) {
  const [form, setForm] = useState({ name: '', phone: '', email: '', cin: '' });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.from('clients').insert([{ ...form, agency_id: agency.id }]);
    if (error) alert('Error: ' + error.message);
    else onAdded();
    setLoading(false);
  };

  return (
    <div className="fixed inset-0 bg-stone-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-md p-6">
        <div className="flex items-center justify-between mb-5">
          <h3 className="text-xl font-bold">{t('add_client')}</h3>
          <button onClick={onClose}><X className="w-5 h-5" /></button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-3">
          <input type="text" value={form.name} onChange={e => setForm({...form, name: e.target.value})} placeholder={t('client_name')} required className="w-full px-3 py-2 border rounded-lg" />
          <input type="text" value={form.phone} onChange={e => setForm({...form, phone: e.target.value})} placeholder={t('phone')} required className="w-full px-3 py-2 border rounded-lg" />
          <input type="email" value={form.email} onChange={e => setForm({...form, email: e.target.value})} placeholder={t('email')} className="w-full px-3 py-2 border rounded-lg" />
          <input type="text" value={form.cin} onChange={e => setForm({...form, cin: e.target.value})} placeholder={t('cin')} className="w-full px-3 py-2 border rounded-lg" />
          <div className="flex gap-2 pt-2">
            <button type="button" onClick={onClose} className="flex-1 py-2 bg-stone-100 rounded-lg">{t('cancel')}</button>
            <button type="submit" disabled={loading} className="flex-1 py-2 bg-amber-500 text-stone-900 font-bold rounded-lg disabled:opacity-50">
              {loading ? t('please_wait') : t('add')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ==================== CreateAgencyButton ====================
function CreateAgencyButton({ user, onCreated, t }) {
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);

  const handleCreate = async () => {
    if (!name) return;
    setLoading(true);
    const { error } = await supabase.from('agencies').insert([{ user_id: user.id, name, email: user.email }]);
    if (error) alert('Error: ' + error.message);
    else onCreated();
    setLoading(false);
  };

  return (
    <div className="space-y-3">
      <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder={t('agency_name_placeholder')} className="w-full px-4 py-3 border rounded-xl text-center" />
      <button onClick={handleCreate} disabled={loading} className="w-full bg-amber-500 hover:bg-amber-600 text-stone-900 font-bold py-3 rounded-xl">
        {loading ? t('please_wait') : t('create_agency')}
      </button>
    </div>
  );
}

// ==================== KPI Card ====================
function KPICard({ icon: Icon, label, value, color }) {
  const colors = {
    blue: 'bg-blue-100 text-blue-700',
    emerald: 'bg-emerald-100 text-emerald-700',
    amber: 'bg-amber-100 text-amber-700',
    rose: 'bg-rose-100 text-rose-700',
  };
  return (
    <div className="bg-white rounded-2xl p-5 border border-stone-200">
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-3 ${colors[color]}`}>
        <Icon className="w-5 h-5" />
      </div>
      <div className="text-stone-500 text-xs font-medium mb-1">{label}</div>
      <div className="text-2xl font-bold text-stone-900">{value}</div>
    </div>
  );
}

// ==================== Fleet View ====================
function FleetView({ cars, agency, onUpdate, showAdd, setShowAdd, t }) {
  const handleDelete = async (id) => {
    if (!confirm(t('delete_confirm'))) return;
    await supabase.from('cars').delete().eq('id', id);
    onUpdate();
  };

  const cycleStatus = async (car) => {
    const statuses = ['available', 'rented', 'maintenance'];
    const idx = statuses.indexOf(car.status);
    const newStatus = statuses[(idx + 1) % statuses.length];
    await supabase.from('cars').update({ status: newStatus }).eq('id', car.id);
    onUpdate();
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-stone-900">{t('fleet')}</h1>
          <p className="text-stone-600 mt-1">{cars.length} {t('fleet_count')}</p>
        </div>
        <button onClick={() => setShowAdd(true)} className="bg-amber-500 hover:bg-amber-600 text-stone-900 font-semibold px-4 py-2 rounded-lg flex items-center gap-2">
          <Plus className="w-4 h-4" /> {t('add_car')}
        </button>
      </div>

      {cars.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-stone-200">
          <Car className="w-12 h-12 mx-auto text-stone-300 mb-3" />
          <p className="text-stone-500">{t('empty_fleet')}</p>
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-4">
          {cars.map(car => (
            <div key={car.id} className="bg-white rounded-2xl border border-stone-200 p-4 hover:shadow-md transition">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h4 className="font-bold text-stone-900">{car.name}</h4>
                  <div className="text-xs text-stone-500">{car.plate}</div>
                </div>
                <span className={`text-xs px-2 py-1 rounded-full ${
                  car.status === 'available' ? 'bg-emerald-100 text-emerald-700' :
                  car.status === 'rented' ? 'bg-amber-100 text-amber-700' :
                  'bg-rose-100 text-rose-700'
                }`}>
                  {car.status === 'available' ? t('status_available') : car.status === 'rented' ? t('status_rented') : t('status_maintenance')}
                </span>
              </div>
              <div className="text-2xl font-bold text-stone-900 mb-3">
                {car.daily_rate} <span className="text-sm font-normal text-stone-500">{t('daily_rate_short')}</span>
              </div>
              <div className="flex gap-2">
                <button onClick={() => cycleStatus(car)} className="flex-1 text-xs py-2 bg-stone-100 hover:bg-stone-200 rounded-lg">
                  {t('change_status')}
                </button>
                <button onClick={() => handleDelete(car.id)} className="text-xs py-2 px-3 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-lg">
                  {t('delete')}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showAdd && <AddCarModal agency={agency} onClose={() => setShowAdd(false)} onAdded={() => { onUpdate(); setShowAdd(false); }} t={t} />}
    </div>
  );
}

// ==================== Add Car Modal ====================
function AddCarModal({ agency, onClose, onAdded, t }) {
  const [form, setForm] = useState({ name: '', plate: '', year: 2024, daily_rate: 250, fuel: 'Diesel' });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.from('cars').insert([{ ...form, agency_id: agency.id, status: 'available' }]).select();
    if (error) alert('Error: ' + error.message);
    else onAdded();
    setLoading(false);
  };

  return (
    <div className="fixed inset-0 bg-stone-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-md p-6">
        <div className="flex items-center justify-between mb-5">
          <h3 className="text-xl font-bold text-stone-900">{t('add_car_title')}</h3>
          <button onClick={onClose}><X className="w-5 h-5" /></button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-3">
          <input type="text" value={form.name} onChange={e => setForm({...form, name: e.target.value})} placeholder={t('car_model_placeholder')} required className="w-full px-3 py-2 border rounded-lg" />
          <input type="text" value={form.plate} onChange={e => setForm({...form, plate: e.target.value})} placeholder={t('car_plate')} required className="w-full px-3 py-2 border rounded-lg" />
          <div className="grid grid-cols-2 gap-3">
            <input type="number" value={form.year} onChange={e => setForm({...form, year: +e.target.value})} placeholder={t('car_year')} className="px-3 py-2 border rounded-lg" />
            <input type="number" value={form.daily_rate} onChange={e => setForm({...form, daily_rate: +e.target.value})} placeholder={t('car_daily_rate')} required className="px-3 py-2 border rounded-lg" />
          </div>
          <select value={form.fuel} onChange={e => setForm({...form, fuel: e.target.value})} className="w-full px-3 py-2 border rounded-lg bg-white">
            <option>Diesel</option><option>Essence</option><option>Hybride</option>
          </select>
          <div className="flex gap-2 pt-2">
            <button type="button" onClick={onClose} className="flex-1 py-2 bg-stone-100 rounded-lg">{t('cancel')}</button>
            <button type="submit" disabled={loading} className="flex-1 py-2 bg-amber-500 text-stone-900 font-bold rounded-lg disabled:opacity-50">
              {loading ? t('please_wait') : t('add')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}