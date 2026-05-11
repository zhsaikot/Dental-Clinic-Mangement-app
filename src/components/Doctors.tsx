import React, { useState, useEffect } from 'react';
import { db } from '../lib/firebase';
import { collection, addDoc, onSnapshot, query, doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { Doctor, WorkingHours } from '../types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { Plus, Stethoscope, Mail, Phone, Clock, FileText, Camera, Edit2, Trash2, Calendar as CalendarIcon } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

const DEFAULT_WORKING_HOURS: WorkingHours[] = DAYS.map(day => ({
  day,
  startTime: '09:00',
  endTime: '17:00',
  enabled: !['Saturday', 'Sunday'].includes(day)
}));

export default function Doctors({ clinicId }: { clinicId: string }) {
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editingDoctor, setEditingDoctor] = useState<Doctor | null>(null);
  const [newDoctor, setNewDoctor] = useState({ 
    name: '', 
    specialization: '', 
    email: '',
    phone: '',
    bio: '',
    availability: '',
    photoURL: '',
    workingHours: DEFAULT_WORKING_HOURS
  });
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    const q = query(collection(db, `clinics/${clinicId}/doctors`));
    const unsub = onSnapshot(q, (snapshot) => {
      setDoctors(snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Doctor)));
    });
    return () => unsub();
  }, [clinicId]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>, isEdit: boolean = false) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 500000) { // 500KB limit for base64 in firestore
      toast.error('Image is too large. Please select an image smaller than 500KB.');
      return;
    }

    setUploading(true);
    const reader = new FileReader();
    reader.onloadend = () => {
      if (isEdit && editingDoctor) {
        setEditingDoctor({ ...editingDoctor, photoURL: reader.result as string });
      } else {
        setNewDoctor(prev => ({ ...prev, photoURL: reader.result as string }));
      }
      setUploading(false);
    };
    reader.readAsDataURL(file);
  };

  const handleAddDoctor = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await addDoc(collection(db, `clinics/${clinicId}/doctors`), {
        ...newDoctor,
        clinicId
      });
      toast.success('Doctor added successfully');
      setIsAddOpen(false);
      setNewDoctor({ 
        name: '', 
        specialization: '', 
        email: '',
        phone: '',
        bio: '',
        availability: '',
        photoURL: '',
        workingHours: DEFAULT_WORKING_HOURS
      });
    } catch (error) {
      toast.error('Failed to add doctor');
    }
  };

  const handleUpdateDoctor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDoctor || !editingDoctor.id) return;
    try {
      const { id, ...data } = editingDoctor;
      await updateDoc(doc(db, `clinics/${clinicId}/doctors`, id), data);
      toast.success('Doctor updated successfully');
      setIsEditOpen(false);
      setEditingDoctor(null);
    } catch (error) {
      toast.error('Failed to update doctor');
    }
  };

  const handleDeleteDoctor = async (id: string) => {
    if (!confirm('Are you sure you want to delete this doctor?')) return;
    try {
      await deleteDoc(doc(db, `clinics/${clinicId}/doctors`, id));
      toast.success('Doctor deleted successfully');
    } catch (error) {
      toast.error('Failed to delete doctor');
    }
  };

  const updateWorkingHour = (index: number, field: keyof WorkingHours, value: any, isEdit: boolean) => {
    if (isEdit && editingDoctor) {
      const updated = [...(editingDoctor.workingHours || DEFAULT_WORKING_HOURS)];
      updated[index] = { ...updated[index], [field]: value };
      setEditingDoctor({ ...editingDoctor, workingHours: updated });
    } else {
      const updated = [...newDoctor.workingHours];
      updated[index] = { ...updated[index], [field]: value };
      setNewDoctor({ ...newDoctor, workingHours: updated });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-neutral-900">Doctors</h1>
          <p className="text-neutral-500 mt-1">Manage your clinic's medical staff and their schedules.</p>
        </div>
        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogTrigger
            render={
              <Button className="gap-2 bg-primary hover:bg-primary/90 shadow-lg shadow-primary/20 transition-all hover:scale-105">
                <Plus className="w-4 h-4" /> Add Doctor
              </Button>
            }
          />
          <DialogContent className="max-w-3xl">
            <DialogHeader>
              <DialogTitle className="text-2xl font-bold">Add New Doctor</DialogTitle>
            </DialogHeader>
            <ScrollArea className="max-h-[80vh] pr-4">
              <form onSubmit={handleAddDoctor} className="space-y-8 py-4">
                <div className="flex flex-col items-center gap-4 mb-6">
                  <div className="relative group">
                    <Avatar className="h-24 w-24 border-4 border-primary/10 shadow-inner">
                      <AvatarImage src={newDoctor.photoURL} className="object-cover" />
                      <AvatarFallback className="bg-primary/5 text-primary text-2xl font-bold">
                        {newDoctor.name ? newDoctor.name[0] : <Camera className="w-8 h-8 opacity-50" />}
                      </AvatarFallback>
                    </Avatar>
                    <label className="absolute bottom-0 right-0 bg-primary text-white p-2 rounded-full cursor-pointer shadow-lg hover:scale-110 transition-transform">
                      <Camera className="w-4 h-4" />
                      <input type="file" className="hidden" accept="image/*" onChange={(e) => handleImageUpload(e, false)} />
                    </label>
                  </div>
                  <p className="text-xs text-neutral-500">Upload a professional profile picture (max 500KB)</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label htmlFor="name" className="text-sm font-semibold">Full Name</Label>
                    <Input id="name" placeholder="Dr. Jane Smith" value={newDoctor.name} onChange={e => setNewDoctor({...newDoctor, name: e.target.value})} required className="focus-visible:ring-primary" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="specialization" className="text-sm font-semibold">Specialization</Label>
                    <Input id="specialization" placeholder="e.g. Orthodontist" value={newDoctor.specialization} onChange={e => setNewDoctor({...newDoctor, specialization: e.target.value})} required className="focus-visible:ring-primary" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email" className="text-sm font-semibold">Email</Label>
                    <Input id="email" type="email" placeholder="jane.smith@dentflow.com" value={newDoctor.email} onChange={e => setNewDoctor({...newDoctor, email: e.target.value})} required className="focus-visible:ring-primary" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="phone" className="text-sm font-semibold">Phone Number</Label>
                    <Input id="phone" placeholder="+1 (555) 000-0000" value={newDoctor.phone} onChange={e => setNewDoctor({...newDoctor, phone: e.target.value})} className="focus-visible:ring-primary" />
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-primary font-semibold border-b pb-2">
                    <CalendarIcon className="w-5 h-5" />
                    <h3>Weekly Availability</h3>
                  </div>
                  <div className="space-y-3">
                    {newDoctor.workingHours.map((wh, idx) => (
                      <div key={wh.day} className="flex items-center gap-4 p-3 rounded-lg bg-neutral-50 border border-neutral-100">
                        <div className="flex items-center gap-3 w-32">
                          <input 
                            type="checkbox" 
                            checked={wh.enabled} 
                            onChange={(e) => updateWorkingHour(idx, 'enabled', e.target.checked, false)}
                            className="w-4 h-4 rounded border-neutral-300 text-primary focus:ring-primary"
                          />
                          <span className={`text-sm font-medium ${wh.enabled ? 'text-neutral-900' : 'text-neutral-400'}`}>{wh.day}</span>
                        </div>
                        <div className="flex items-center gap-2 flex-1">
                          <Input 
                            type="time" 
                            value={wh.startTime} 
                            disabled={!wh.enabled}
                            onChange={(e) => updateWorkingHour(idx, 'startTime', e.target.value, false)}
                            className="h-8 text-xs"
                          />
                          <span className="text-neutral-400">to</span>
                          <Input 
                            type="time" 
                            value={wh.endTime} 
                            disabled={!wh.enabled}
                            onChange={(e) => updateWorkingHour(idx, 'endTime', e.target.value, false)}
                            className="h-8 text-xs"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="bio" className="text-sm font-semibold">Short Biography</Label>
                  <textarea 
                    id="bio" 
                    placeholder="Tell us about the doctor's experience and expertise..." 
                    value={newDoctor.bio} 
                    onChange={e => setNewDoctor({...newDoctor, bio: e.target.value})}
                    className="w-full min-h-[100px] rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  />
                </div>

                <DialogFooter className="pt-4">
                  <Button type="button" variant="outline" onClick={() => setIsAddOpen(false)}>Cancel</Button>
                  <Button type="submit" disabled={uploading} className="bg-primary hover:bg-primary/90">
                    {uploading ? 'Uploading...' : 'Save Doctor Profile'}
                  </Button>
                </DialogFooter>
              </form>
            </ScrollArea>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {doctors.map((doctor) => (
          <Card key={doctor.id} className="group overflow-hidden border-none shadow-md hover:shadow-xl transition-all duration-300 bg-white">
            <div className="h-2 bg-primary/20 group-hover:bg-primary transition-colors" />
            <CardHeader className="pb-4">
              <div className="flex items-start gap-4">
                <Avatar className="h-16 w-16 border-2 border-white shadow-md ring-2 ring-primary/10">
                  <AvatarImage src={doctor.photoURL} className="object-cover" />
                  <AvatarFallback className="bg-primary/5 text-primary font-bold text-xl">
                    {doctor.name.split(' ').map(n => n[0]).join('')}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-xl font-bold truncate text-neutral-900">{doctor.name}</CardTitle>
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-neutral-400 hover:text-primary" onClick={() => { setEditingDoctor(doctor); setIsEditOpen(true); }}>
                        <Edit2 className="w-4 h-4" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-neutral-400 hover:text-destructive" onClick={() => doctor.id && handleDeleteDoctor(doctor.id)}>
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                  <p className="text-sm text-primary font-semibold flex items-center gap-1">
                    <Stethoscope className="w-3 h-3" />
                    {doctor.specialization}
                  </p>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {doctor.bio && (
                <p className="text-sm text-neutral-600 line-clamp-2 italic">
                  "{doctor.bio}"
                </p>
              )}
              <div className="space-y-2 pt-2 border-t border-neutral-50">
                <div className="flex items-center gap-3 text-sm text-neutral-600">
                  <div className="w-8 h-8 rounded-full bg-neutral-50 flex items-center justify-center text-primary">
                    <Mail className="w-4 h-4" />
                  </div>
                  <span className="truncate">{doctor.email}</span>
                </div>
                {doctor.phone && (
                  <div className="flex items-center gap-3 text-sm text-neutral-600">
                    <div className="w-8 h-8 rounded-full bg-neutral-50 flex items-center justify-center text-primary">
                      <Phone className="w-4 h-4" />
                    </div>
                    <span>{doctor.phone}</span>
                  </div>
                )}
                <div className="flex items-start gap-3 text-sm text-neutral-600">
                  <div className="w-8 h-8 rounded-full bg-neutral-50 flex items-center justify-center text-primary shrink-0">
                    <Clock className="w-4 h-4" />
                  </div>
                  <div className="flex flex-wrap gap-1 pt-1">
                    {doctor.workingHours?.filter(wh => wh.enabled).length ? (
                      doctor.workingHours.filter(wh => wh.enabled).map(wh => (
                        <span key={wh.day} className="text-[10px] bg-neutral-100 text-neutral-600 px-1.5 py-0.5 rounded">
                          {wh.day.slice(0, 3)}: {wh.startTime}-{wh.endTime}
                        </span>
                      ))
                    ) : (
                      <span className="text-neutral-400 italic">No hours set</span>
                    )}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
        {doctors.length === 0 && (
          <div className="col-span-full flex flex-col items-center justify-center py-20 bg-white rounded-2xl border-2 border-dashed border-neutral-200">
            <div className="w-16 h-16 bg-neutral-50 rounded-full flex items-center justify-center mb-4">
              <Stethoscope className="w-8 h-8 text-neutral-300" />
            </div>
            <h3 className="text-lg font-semibold text-neutral-900">No doctors found</h3>
            <p className="text-neutral-500 max-w-xs text-center mt-2">
              Start by adding your first medical professional to the clinic.
            </p>
            <Button variant="outline" className="mt-6" onClick={() => setIsAddOpen(true)}>
              Add Doctor Now
            </Button>
          </div>
        )}
      </div>

      {/* Edit Doctor Dialog */}
      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold">Edit Doctor Profile</DialogTitle>
          </DialogHeader>
          <ScrollArea className="max-h-[80vh] pr-4">
            {editingDoctor && (
              <form onSubmit={handleUpdateDoctor} className="space-y-8 py-4">
                <div className="flex flex-col items-center gap-4 mb-6">
                  <div className="relative group">
                    <Avatar className="h-24 w-24 border-4 border-primary/10 shadow-inner">
                      <AvatarImage src={editingDoctor.photoURL} className="object-cover" />
                      <AvatarFallback className="bg-primary/5 text-primary text-2xl font-bold">
                        {editingDoctor.name ? editingDoctor.name[0] : <Camera className="w-8 h-8 opacity-50" />}
                      </AvatarFallback>
                    </Avatar>
                    <label className="absolute bottom-0 right-0 bg-primary text-white p-2 rounded-full cursor-pointer shadow-lg hover:scale-110 transition-transform">
                      <Camera className="w-4 h-4" />
                      <input type="file" className="hidden" accept="image/*" onChange={(e) => handleImageUpload(e, true)} />
                    </label>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label htmlFor="edit-name" className="text-sm font-semibold">Full Name</Label>
                    <Input id="edit-name" value={editingDoctor.name} onChange={e => setEditingDoctor({...editingDoctor, name: e.target.value})} required className="focus-visible:ring-primary" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="edit-specialization" className="text-sm font-semibold">Specialization</Label>
                    <Input id="edit-specialization" value={editingDoctor.specialization} onChange={e => setEditingDoctor({...editingDoctor, specialization: e.target.value})} required className="focus-visible:ring-primary" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="edit-email" className="text-sm font-semibold">Email</Label>
                    <Input id="edit-email" type="email" value={editingDoctor.email} onChange={e => setEditingDoctor({...editingDoctor, email: e.target.value})} required className="focus-visible:ring-primary" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="edit-phone" className="text-sm font-semibold">Phone Number</Label>
                    <Input id="edit-phone" value={editingDoctor.phone || ''} onChange={e => setEditingDoctor({...editingDoctor, phone: e.target.value})} className="focus-visible:ring-primary" />
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-primary font-semibold border-b pb-2">
                    <CalendarIcon className="w-5 h-5" />
                    <h3>Weekly Availability</h3>
                  </div>
                  <div className="space-y-3">
                    {(editingDoctor.workingHours || DEFAULT_WORKING_HOURS).map((wh, idx) => (
                      <div key={wh.day} className="flex items-center gap-4 p-3 rounded-lg bg-neutral-50 border border-neutral-100">
                        <div className="flex items-center gap-3 w-32">
                          <input 
                            type="checkbox" 
                            checked={wh.enabled} 
                            onChange={(e) => updateWorkingHour(idx, 'enabled', e.target.checked, true)}
                            className="w-4 h-4 rounded border-neutral-300 text-primary focus:ring-primary"
                          />
                          <span className={`text-sm font-medium ${wh.enabled ? 'text-neutral-900' : 'text-neutral-400'}`}>{wh.day}</span>
                        </div>
                        <div className="flex items-center gap-2 flex-1">
                          <Input 
                            type="time" 
                            value={wh.startTime} 
                            disabled={!wh.enabled}
                            onChange={(e) => updateWorkingHour(idx, 'startTime', e.target.value, true)}
                            className="h-8 text-xs"
                          />
                          <span className="text-neutral-400">to</span>
                          <Input 
                            type="time" 
                            value={wh.endTime} 
                            disabled={!wh.enabled}
                            onChange={(e) => updateWorkingHour(idx, 'endTime', e.target.value, true)}
                            className="h-8 text-xs"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="edit-bio" className="text-sm font-semibold">Short Biography</Label>
                  <textarea 
                    id="edit-bio" 
                    value={editingDoctor.bio || ''} 
                    onChange={e => setEditingDoctor({...editingDoctor, bio: e.target.value})}
                    className="w-full min-h-[100px] rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  />
                </div>

                <DialogFooter className="pt-4">
                  <Button type="button" variant="outline" onClick={() => setIsEditOpen(false)}>Cancel</Button>
                  <Button type="submit" disabled={uploading} className="bg-primary hover:bg-primary/90">
                    {uploading ? 'Uploading...' : 'Update Doctor Profile'}
                  </Button>
                </DialogFooter>
              </form>
            )}
          </ScrollArea>
        </DialogContent>
      </Dialog>
    </div>
  );
}



