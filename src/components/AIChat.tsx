import { useState, useEffect, useRef } from 'react';
import { db } from '../lib/firebase';
import { collection, onSnapshot, addDoc } from 'firebase/firestore';
import { ChatMessage, Doctor, Patient } from '../types';
import { getAIChatResponse } from '../services/geminiService';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Send, Bot, User } from 'lucide-react';
import { toast } from 'sonner';

export default function AIChat({ clinicId }: { clinicId: string }) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    { role: 'model', text: 'Hello! I am your DentFlow AI assistant. How can I help you with your appointments today?' }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const docUnsub = onSnapshot(collection(db, `clinics/${clinicId}/doctors`), (s) => {
      setDoctors(s.docs.map(d => ({ id: d.id, ...d.data() } as Doctor)));
    });
    const patUnsub = onSnapshot(collection(db, `clinics/${clinicId}/patients`), (s) => {
      setPatients(s.docs.map(d => ({ id: d.id, ...d.data() } as Patient)));
    });
    return () => { docUnsub(); patUnsub(); };
  }, [clinicId]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || loading) return;

    const userMessage: ChatMessage = { role: 'user', text: input };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setLoading(true);

    try {
      const response = await getAIChatResponse([...messages, userMessage], doctors, patients);
      
      if (response.functionCalls) {
        for (const call of response.functionCalls) {
          if (call.name === 'bookAppointment') {
            const args = call.args as any;
            const patient = patients.find(p => p.name.toLowerCase() === args.patientName.toLowerCase());
            const doctor = doctors.find(d => d.name.toLowerCase() === args.doctorName.toLowerCase());

            if (patient && doctor) {
              await addDoc(collection(db, `clinics/${clinicId}/appointments`), {
                patientId: patient.id,
                doctorId: doctor.id,
                clinicId,
                dateTime: `${args.date}T${args.time}`,
                status: 'pending',
                reason: args.reason
              });
              setMessages(prev => [...prev, { role: 'model', text: `Successfully booked an appointment for ${args.patientName} with Dr. ${args.doctorName} on ${args.date} at ${args.time}.` }]);
              toast.success('Appointment booked via AI');
            } else {
              setMessages(prev => [...prev, { role: 'model', text: `I couldn't find the patient or doctor you mentioned. Please make sure they are registered in the system.` }]);
            }
          }
        }
      } else {
        setMessages(prev => [...prev, { role: 'model', text: response.text || "I'm sorry, I couldn't process that." }]);
      }
    } catch (error) {
      toast.error('AI response failed');
      setMessages(prev => [...prev, { role: 'model', text: "Sorry, I'm having trouble connecting right now." }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="h-[calc(100vh-8rem)] flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold tracking-tight">AI Assistant</h1>
      </div>

      <Card className="flex-1 flex flex-col overflow-hidden border-none shadow-lg">
        <CardHeader className="border-b bg-white">
          <CardTitle className="text-lg flex items-center gap-2">
            <Bot className="w-5 h-5 text-primary" />
            Booking Assistant
          </CardTitle>
        </CardHeader>
        <CardContent className="flex-1 p-0 flex flex-col bg-neutral-50/50">
          <ScrollArea className="flex-1 p-4" ref={scrollRef}>
            <div className="space-y-4">
              {messages.map((m, i) => (
                <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`flex gap-3 max-w-[80%] ${m.role === 'user' ? 'flex-row-reverse' : ''}`}>
                    <Avatar className="h-8 w-8 shrink-0">
                      <AvatarFallback className={m.role === 'user' ? 'bg-primary text-white' : 'bg-neutral-200'}>
                        {m.role === 'user' ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                      </AvatarFallback>
                    </Avatar>
                    <div className={`rounded-2xl px-4 py-2 text-sm ${
                      m.role === 'user' 
                        ? 'bg-primary text-white rounded-tr-none' 
                        : 'bg-white border border-neutral-200 rounded-tl-none shadow-sm'
                    }`}>
                      {m.text}
                    </div>
                  </div>
                </div>
              ))}
              {loading && (
                <div className="flex justify-start">
                  <div className="flex gap-3 max-w-[80%]">
                    <Avatar className="h-8 w-8 shrink-0">
                      <AvatarFallback className="bg-neutral-200">
                        <Bot className="w-4 h-4" />
                      </AvatarFallback>
                    </Avatar>
                    <div className="bg-white border border-neutral-200 rounded-2xl rounded-tl-none px-4 py-2 shadow-sm">
                      <div className="flex gap-1">
                        <span className="w-1.5 h-1.5 bg-neutral-300 rounded-full animate-bounce"></span>
                        <span className="w-1.5 h-1.5 bg-neutral-300 rounded-full animate-bounce [animation-delay:0.2s]"></span>
                        <span className="w-1.5 h-1.5 bg-neutral-300 rounded-full animate-bounce [animation-delay:0.4s]"></span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </ScrollArea>
          
          <div className="p-4 bg-white border-t">
            <form onSubmit={(e) => { e.preventDefault(); handleSend(); }} className="flex gap-2">
              <Input 
                placeholder="Ask to book an appointment..." 
                value={input}
                onChange={(e) => setInput(e.target.value)}
                className="flex-1"
              />
              <Button type="submit" disabled={loading || !input.trim()}>
                <Send className="w-4 h-4" />
              </Button>
            </form>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
