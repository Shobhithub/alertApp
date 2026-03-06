
import React, { useState, useEffect } from 'react';
import { HashRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Auth from './components/Auth';
import Dashboard from './components/Dashboard';
import { User } from './types';
import { STORAGE_KEYS } from './constants';

const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const savedUser = localStorage.getItem(STORAGE_KEYS.CURRENT_USER);
    if (savedUser) {
      setCurrentUser(JSON.parse(savedUser));
    }
    setLoading(false);
  }, []);

  const handleLogin = (user: User) => {
    localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(user));
    setCurrentUser(user);
  };

  const handleLogout = () => {
    localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
    setCurrentUser(null);
  };

  const updateUser = (updatedUser: User) => {
    // Update current session
    setCurrentUser(updatedUser);
    localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(updatedUser));
    
    // Update Mock DB
    const usersJson = localStorage.getItem(STORAGE_KEYS.USERS_DB);
    if (usersJson) {
      const users: User[] = JSON.parse(usersJson);
      const index = users.findIndex(u => u.email === updatedUser.email);
      if (index !== -1) {
        users[index] = updatedUser;
        localStorage.setItem(STORAGE_KEYS.USERS_DB, JSON.stringify(users));
      }
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-red-600 animate-pulse text-2xl font-bold">SECURE BOOT...</div>
      </div>
    );
  }

  return (
    <Router>
      <Routes>
        <Route 
          path="/login" 
          element={!currentUser ? <Auth onAuthSuccess={handleLogin} /> : <Navigate to="/" />} 
        />
        <Route 
          path="/" 
          element={
            currentUser ? (
              <Dashboard user={currentUser} onLogout={handleLogout} onUpdateUser={updateUser} />
            ) : (
              <Navigate to="/login" />
            )
          } 
        />
      </Routes>
    </Router>
  );
};

export default App;
