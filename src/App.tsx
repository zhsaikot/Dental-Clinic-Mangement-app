import React, { useState, useEffect } from 'react';
import { auth, db, googleProvider } from './lib/firebase';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { collection, query, where, onSnapshot, doc, setDoc } from 'firebase/firestore';
import { Clinic } from './types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Toaster, toast } from 'sonner';
import { LayoutDashboard, Users, Calendar, CreditCard, MessageSquare, LogOut, Stethoscope } from 'lucide-react';
import Dashboard from './components/Dashboard';
import Patients from './components/Patients';
import Doctors from './components/Doctors';
import Appointments from './components/Appointments';
import Billing from './components/Billing';
import AIChat from './components/AIChat';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [clinic, setClinic] = useState<Clinic | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [newClinicName, setNewClinicName] = useState('');

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUser(user);
      if (user) {
        // Check if user has a clinic
        const q = query(collection(db, 'clinics'), where('ownerUid', '==', user.uid));
        const unsubClinic = onSnapshot(q, (snapshot) => {
          if (!snapshot.empty) {
            const clinicDoc = snapshot.docs[0];
            setClinic({ id: clinicDoc.id, ...clinicDoc.data() } as Clinic);
          } else {
            setClinic(null);
          }
          setLoading(false);
        });
        return () => unsubClinic();
      } else {
        setClinic(null);
        setLoading(false);
      }
    });
    return () => unsubscribe();
  }, []);

  const handleLogin = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      toast.error('Login failed');
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
    setActiveTab('dashboard');
  };

  const handleCreateClinic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !newClinicName) return;
    try {
      const clinicRef = doc(collection(db, 'clinics'));
      await setDoc(clinicRef, {
        name: newClinicName,
        ownerUid: user.uid,
        createdAt: new Date().toISOString()
      });
      toast.success('Clinic created successfully');
    } catch (error) {
      toast.error('Failed to create clinic');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-neutral-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-neutral-50 p-4">
        <Card className="w-full max-w-md border-none shadow-xl">
          <CardHeader className="text-center space-y-2">
            <div className="mx-auto bg-primary/10 w-16 h-16 rounded-full flex items-center justify-center mb-2">
              <Stethoscope className="w-8 h-8 text-primary" />
            </div>
            <CardTitle className="text-3xl font-bold tracking-tight">DentFlow</CardTitle>
            <CardDescription>Professional Dental Management System</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-center text-neutral-500 text-sm">
              Manage patients, schedules, and billing all in one place.
            </p>
            <Button onClick={handleLogin} className="w-full h-12 text-lg font-medium" size="lg">
              Sign in with Google
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!clinic) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-neutral-50 p-4">
        <Card className="w-full max-w-md border-none shadow-xl">
          <CardHeader className="space-y-1">
            <CardTitle className="text-2xl font-bold">Setup Your Clinic</CardTitle>
            <CardDescription>Enter your clinic details to get started</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreateClinic} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="clinicName">Clinic Name</Label>
                <Input
                  id="clinicName"
                  placeholder="e.g. Bright Smile Dental"
                  value={newClinicName}
                  onChange={(e) => setNewClinicName(e.target.value)}
                  required
                />
              </div>
              <Button type="submit" className="w-full">Create Clinic</Button>
              <Button variant="ghost" onClick={handleLogout} className="w-full">Sign Out</Button>
            </form>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-50 flex flex-col md:flex-row">
      <Toaster position="top-right" />
      
      {/* Sidebar */}
      <aside className="w-full md:w-64 bg-white border-r border-neutral-200 p-4 flex flex-col gap-2">
        <div className="flex items-center gap-2 px-2 mb-8">
          <Stethoscope className="w-6 h-6 text-primary" />
          <span className="font-bold text-xl tracking-tight">DentFlow</span>
        </div>
        
        <nav className="flex-1 space-y-1">
          {[
            { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
            { id: 'patients', label: 'Patients', icon: Users },
            { id: 'doctors', label: 'Doctors', icon: Stethoscope },
            { id: 'appointments', label: 'Appointments', icon: Calendar },
            { id: 'billing', label: 'Billing', icon: CreditCard },
            { id: 'ai-chat', label: 'AI Assistant', icon: MessageSquare },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                activeTab === item.id
                  ? 'bg-primary text-white'
                  : 'text-neutral-600 hover:bg-neutral-100'
              }`}
            >
              <item.icon className="w-4 h-4" />
              {item.label}
            </button>
          ))}
        </nav>

        <div className="pt-4 border-t border-neutral-100">
          <div className="px-3 py-2 mb-2">
            <p className="text-xs font-semibold text-neutral-400 uppercase tracking-wider">Clinic</p>
            <p className="text-sm font-medium text-neutral-900 truncate">{clinic.name}</p>
          </div>
          <Button variant="ghost" className="w-full justify-start gap-3 text-neutral-600 hover:text-red-600 hover:bg-red-50" onClick={handleLogout}>
            <LogOut className="w-4 h-4" />
            Sign Out
          </Button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-4 md:p-8 overflow-auto">
        <div className="max-w-7xl mx-auto">
          {activeTab === 'dashboard' && <Dashboard clinicId={clinic.id!} />}
          {activeTab === 'patients' && <Patients clinicId={clinic.id!} />}
          {activeTab === 'doctors' && <Doctors clinicId={clinic.id!} />}
          {activeTab === 'appointments' && <Appointments clinicId={clinic.id!} />}
          {activeTab === 'billing' && <Billing clinicId={clinic.id!} />}
          {activeTab === 'ai-chat' && <AIChat clinicId={clinic.id!} />}
        </div>
      </main>
    </div>
  );
}
