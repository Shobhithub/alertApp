
import React, { useState, useEffect } from 'react';
import { User, Contact, AlertLog } from '../types';
import ContactManager from './ContactManager';
import VoiceListener from './VoiceListener';
import EmergencyButton from './EmergencyButton';
import { STORAGE_KEYS } from '../constants';
import { NotificationService } from '../services/NotificationService';

interface DashboardProps {
  user: User;
  onLogout: () => void;
  onUpdateUser: (user: User) => void;
}

const Dashboard: React.FC<DashboardProps> = ({ user, onLogout, onUpdateUser }) => {
  const [activeTab, setActiveTab] = useState<'home' | 'contacts' | 'history' | 'received'>('home');
  const [sentAlerts, setSentAlerts] = useState<AlertLog[]>([]);
  const [receivedAlerts, setReceivedAlerts] = useState<AlertLog[]>([]);
  const [isSending, setIsSending] = useState(false);

  // Load Sent Alerts (My History)
  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.ALERTS);
    if (saved) setSentAlerts(JSON.parse(saved));
  }, []);

  // Fetch Received Alerts (Shared Database)
  const fetchReceivedAlerts = () => {
    const globalJson = localStorage.getItem(STORAGE_KEYS.GLOBAL_ALERTS);
    if (globalJson) {
      const allAlerts: AlertLog[] = JSON.parse(globalJson);
      // Filter alerts where current user is a recipient
      const relevant = allAlerts.filter(a => 
        a.recipients.includes(user.email) && a.senderEmail !== user.email
      );
      setReceivedAlerts(relevant.sort((a, b) => b.timestamp - a.timestamp));
    }
  };

  useEffect(() => {
    fetchReceivedAlerts();
    // Refresh periodically if on received tab
    const interval = setInterval(fetchReceivedAlerts, 10000);
    return () => clearInterval(interval);
  }, [user.email, activeTab]);

  const triggerAlert = async (type: 'voice' | 'button', transcription?: string) => {
    const selectedGuardians = user.contacts.filter(c => c.selected);
    
    if (user.contacts.length === 0) {
      alert("No emergency contacts found! Please add your family members.");
      return;
    }

    if (selectedGuardians.length === 0) {
      alert("No active guardians selected. Please enable at least one contact.");
      return;
    }

    if (!navigator.geolocation) {
      alert("Geolocation is not supported.");
      return;
    }

    setIsSending(true);

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const { latitude, longitude } = position.coords;
          
          const result = await NotificationService.sendEmergencyEmail({
            userName: user.fullName,
            triggerType: type,
            location: { lat: latitude, lng: longitude },
            contacts: selectedGuardians,
            transcription
          });

          const newAlert: AlertLog = {
            id: Date.now().toString(),
            timestamp: Date.now(),
            type,
            senderName: user.fullName,
            senderEmail: user.email,
            location: { lat: latitude, lng: longitude },
            recipients: result.recipients,
            messagePreview: result.messagePreview,
            status: 'sent'
          };

          // Save to My History
          const updatedSent = [newAlert, ...sentAlerts];
          setSentAlerts(updatedSent);
          localStorage.setItem(STORAGE_KEYS.ALERTS, JSON.stringify(updatedSent));

          // Save to Global Database (Shared)
          const globalJson = localStorage.getItem(STORAGE_KEYS.GLOBAL_ALERTS);
          const globalAlerts = globalJson ? JSON.parse(globalJson) : [];
          localStorage.setItem(STORAGE_KEYS.GLOBAL_ALERTS, JSON.stringify([newAlert, ...globalAlerts]));
          
          alert(`SUCCESS: SOS Signal Dispatched to ${result.recipients.length} guardians.`);
        } catch (err: any) {
          alert(`Error: ${err.message}`);
        } finally {
          setIsSending(false);
        }
      },
      () => {
        setIsSending(false);
        alert("Location access denied. Alert aborted.");
      },
      { enableHighAccuracy: true, timeout: 5000 }
    );
  };

  const handleAddContact = (contact: Omit<Contact, 'id' | 'selected'>) => {
    const newContact: Contact = { ...contact, id: Date.now().toString(), selected: true };
    onUpdateUser({ ...user, contacts: [...user.contacts, newContact] });
  };

  const handleDeleteContact = (id: string) => {
    onUpdateUser({ ...user, contacts: user.contacts.filter(c => c.id !== id) });
  };

  const handleToggleContact = (id: string) => {
    onUpdateUser({ 
      ...user, 
      contacts: user.contacts.map(c => c.id === id ? { ...c, selected: !c.selected } : c) 
    });
  };

  return (
    <div className="min-h-screen bg-black text-zinc-100 flex flex-col relative overflow-x-hidden">
      {isSending && (
        <div className="fixed inset-0 z-[100] bg-red-950/80 backdrop-blur-xl flex flex-col items-center justify-center">
          <div className="h-24 w-24 border-4 border-white/20 border-t-white rounded-full animate-spin"></div>
          <h2 className="mt-8 text-2xl font-black italic tracking-tighter uppercase">Broadcasting SOS</h2>
        </div>
      )}

      <header className="border-b border-zinc-800 bg-zinc-900/50 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 bg-red-600 rounded-md flex items-center justify-center font-bold text-white shadow-[0_0_15px_rgba(220,38,38,0.4)]">G</div>
            <span className="font-bold tracking-tight">Guardian</span>
          </div>
          <button onClick={onLogout} className="text-zinc-500 hover:text-white transition-colors text-sm font-medium">Logout</button>
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto p-4 pb-24">
        <div className="mb-6 flex justify-between items-end">
          <div>
            <h2 className="text-xl font-bold mb-1">Status: {user.fullName.split(' ')[0]}</h2>
            <p className="text-zinc-500 text-sm flex items-center gap-2">
              <span className="h-2 w-2 bg-green-500 rounded-full animate-pulse"></span>
              Secure Network Connected
            </p>
          </div>
          {receivedAlerts.length > 0 && activeTab !== 'received' && (
            <button 
              onClick={() => setActiveTab('received')}
              className="bg-red-600 animate-bounce text-[10px] font-black px-2 py-1 rounded text-white uppercase tracking-tighter"
            >
              {receivedAlerts.length} SOS ACTIVE
            </button>
          )}
        </div>

        {activeTab === 'home' && (
          <div className="space-y-8 flex flex-col items-center">
            <VoiceListener onPanicDetected={(text) => triggerAlert('voice', text)} />
            <div className="w-full flex justify-center py-10">
              <EmergencyButton onTrigger={() => triggerAlert('button')} />
            </div>
          </div>
        )}

        {activeTab === 'contacts' && (
          <ContactManager 
            contacts={user.contacts} 
            onAdd={handleAddContact} 
            onDelete={handleDeleteContact} 
            onToggle={handleToggleContact}
          />
        )}

        {activeTab === 'history' && (
          <div className="space-y-4">
            <h3 className="text-lg font-bold">Sent History</h3>
            {sentAlerts.length === 0 ? (
              <p className="p-12 text-center text-zinc-600 border border-dashed border-zinc-800 rounded-xl">No sent alerts.</p>
            ) : (
              sentAlerts.map(alert => (
                <div key={alert.id} className="p-4 bg-zinc-900 border border-zinc-800 rounded-xl">
                  <div className="flex justify-between">
                    <span className="bg-zinc-800 px-2 py-1 rounded text-[10px] uppercase font-bold">{alert.type}</span>
                    <span className="text-[10px] text-zinc-500">{new Date(alert.timestamp).toLocaleString()}</span>
                  </div>
                  <p className="text-xs text-zinc-400 mt-2">Sent to: {alert.recipients.join(', ')}</p>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'received' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold">Received SOS Signals</h3>
              <button onClick={fetchReceivedAlerts} className="text-xs text-zinc-500 hover:text-white uppercase font-bold tracking-widest">Refresh</button>
            </div>
            {receivedAlerts.length === 0 ? (
              <div className="p-12 text-center text-zinc-600 border border-dashed border-zinc-800 rounded-xl">
                No active SOS signals from your network.
              </div>
            ) : (
              receivedAlerts.map(alert => (
                <div key={alert.id} className="p-5 bg-red-950/20 border border-red-600/30 rounded-xl ring-1 ring-red-600/10 animate-in fade-in zoom-in-95">
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex items-center gap-3">
                      <div className="h-12 w-12 bg-red-600 rounded-full flex items-center justify-center font-black text-lg shadow-lg">
                        {alert.senderName.charAt(0)}
                      </div>
                      <div>
                        <h4 className="font-black text-red-500 uppercase tracking-tighter italic">SOS: {alert.senderName}</h4>
                        <p className="text-[10px] text-zinc-500 uppercase font-bold">{new Date(alert.timestamp).toLocaleString()}</p>
                      </div>
                    </div>
                    <div className="bg-red-600 text-[10px] font-black px-2 py-1 rounded uppercase animate-pulse">Active</div>
                  </div>
                  
                  <div className="bg-black/40 p-3 rounded-lg border border-zinc-800 text-xs text-zinc-300 italic mb-4">
                    "{alert.messagePreview?.split('\n')[0] || 'Urgent assistance required.'}"
                  </div>

                  <a 
                    href={`https://www.google.com/maps?q=${alert.location.lat},${alert.location.lng}`} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="w-full bg-red-600 hover:bg-red-700 text-white font-black py-3 rounded-lg flex items-center justify-center gap-2 transition-all uppercase italic text-sm"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
                    </svg>
                    Navigate to Sender
                  </a>
                </div>
              ))
            )}
          </div>
        )}
      </main>

      <nav className="fixed bottom-0 left-0 right-0 bg-zinc-900 border-t border-zinc-800 h-16 flex items-center justify-around px-4 z-50">
        <button onClick={() => setActiveTab('home')} className={`flex flex-col items-center gap-1 ${activeTab === 'home' ? 'text-red-600' : 'text-zinc-500'}`}>
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" /></svg>
          <span className="text-[8px] font-black uppercase tracking-widest">Home</span>
        </button>
        <button onClick={() => setActiveTab('received')} className={`flex flex-col items-center gap-1 relative ${activeTab === 'received' ? 'text-red-600' : 'text-zinc-500'}`}>
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" /></svg>
          <span className="text-[8px] font-black uppercase tracking-widest">Alerts</span>
          {receivedAlerts.length > 0 && <span className="absolute top-0 right-0 h-2 w-2 bg-red-600 rounded-full animate-ping"></span>}
        </button>
        <button onClick={() => setActiveTab('contacts')} className={`flex flex-col items-center gap-1 ${activeTab === 'contacts' ? 'text-red-600' : 'text-zinc-500'}`}>
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 01-9-3.812M13.993 8.667a4 4 0 015.333 0L19 9.167a4 4 0 01-1.833 6.833M15 21h6v-1a6 6 0 00-9-5.197" /></svg>
          <span className="text-[8px] font-black uppercase tracking-widest">Guardians</span>
        </button>
        <button onClick={() => setActiveTab('history')} className={`flex flex-col items-center gap-1 ${activeTab === 'history' ? 'text-red-600' : 'text-zinc-500'}`}>
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
          <span className="text-[8px] font-black uppercase tracking-widest">Log</span>
        </button>
      </nav>
    </div>
  );
};

export default Dashboard;
