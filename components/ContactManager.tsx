
import React, { useState } from 'react';
import { Contact } from '../types';

interface ContactManagerProps {
  contacts: Contact[];
  onAdd: (contact: Omit<Contact, 'id' | 'selected'>) => void;
  onDelete: (id: string) => void;
  onToggle: (id: string) => void;
}

const ContactManager: React.FC<ContactManagerProps> = ({ contacts, onAdd, onDelete, onToggle }) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [showAdd, setShowAdd] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onAdd({ name, email, phone });
    setName('');
    setEmail('');
    setPhone('');
    setShowAdd(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-xl font-bold">Guardians</h3>
        <button 
          onClick={() => setShowAdd(!showAdd)}
          className="bg-zinc-800 hover:bg-zinc-700 text-white px-4 py-2 rounded-lg text-sm transition-colors"
        >
          {showAdd ? 'Cancel' : '+ Add Contact'}
        </button>
      </div>

      {showAdd && (
        <form onSubmit={handleSubmit} className="p-4 bg-zinc-900 border border-zinc-800 rounded-xl space-y-4 animate-in fade-in slide-in-from-top-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-zinc-500 mb-1 uppercase tracking-wider">Full Name</label>
              <input 
                type="text" 
                required 
                className="w-full bg-zinc-800 border border-zinc-700 rounded-lg p-2 text-sm focus:outline-none focus:ring-1 focus:ring-red-600"
                value={name}
                onChange={e => setName(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-500 mb-1 uppercase tracking-wider">Relationship / Phone</label>
              <input 
                type="tel" 
                required 
                className="w-full bg-zinc-800 border border-zinc-700 rounded-lg p-2 text-sm focus:outline-none focus:ring-1 focus:ring-red-600"
                value={phone}
                onChange={e => setPhone(e.target.value)}
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-500 mb-1 uppercase tracking-wider">Email Address</label>
            <input 
              type="email" 
              required 
              className="w-full bg-zinc-800 border border-zinc-700 rounded-lg p-2 text-sm focus:outline-none focus:ring-1 focus:ring-red-600"
              value={email}
              onChange={e => setEmail(e.target.value)}
            />
          </div>
          <button type="submit" className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-2 rounded-lg transition-colors">
            Save Emergency Contact
          </button>
        </form>
      )}

      <div className="space-y-3">
        {contacts.length === 0 ? (
          <div className="p-12 text-center text-zinc-600 border border-dashed border-zinc-800 rounded-2xl">
            <p>No guardians added yet. Your safety network is empty.</p>
          </div>
        ) : (
          contacts.map(contact => (
            <div key={contact.id} className={`p-4 bg-zinc-900 border transition-all rounded-xl flex items-center justify-between group ${contact.selected ? 'border-red-600/50 ring-1 ring-red-600/20' : 'border-zinc-800'}`}>
              <div className="flex items-center gap-4">
                <button 
                  onClick={() => onToggle(contact.id)}
                  className={`h-10 w-10 rounded-full flex items-center justify-center font-bold transition-colors ${contact.selected ? 'bg-red-600 text-white' : 'bg-zinc-800 text-zinc-400'}`}
                >
                  {contact.selected ? (
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                  ) : contact.name.charAt(0)}
                </button>
                <div>
                  <h4 className="font-semibold text-sm flex items-center gap-2">
                    {contact.name}
                    {contact.selected && <span className="text-[10px] bg-red-600/20 text-red-500 px-1.5 py-0.5 rounded font-bold uppercase tracking-widest">Active</span>}
                  </h4>
                  <p className="text-xs text-zinc-500">{contact.email} • {contact.phone}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                 <button 
                  onClick={() => onToggle(contact.id)}
                  className={`text-xs font-bold px-3 py-1.5 rounded transition-colors ${contact.selected ? 'bg-red-600/10 text-red-500' : 'bg-zinc-800 text-zinc-500 hover:text-white'}`}
                >
                  {contact.selected ? 'Disable' : 'Enable'}
                </button>
                <button 
                  onClick={() => onDelete(contact.id)}
                  className="text-zinc-600 hover:text-red-500 transition-all p-2"
                  title="Remove Contact"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default ContactManager;
