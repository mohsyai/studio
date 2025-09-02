
"use client";

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useToast } from '@/hooks/use-toast';
import type { User } from '@/lib/types';
import { Check, ArrowLeft, Shield, Briefcase, User as UserIcon, Loader2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { collection, query, where, onSnapshot, doc, updateDoc } from 'firebase/firestore';
import { db, auth } from '@/lib/firebase/config';
import { onAuthStateChanged } from 'firebase/auth';

const roleIcons = {
    admin: <Shield className="mr-2 h-5 w-5 text-primary" />,
    manager: <Briefcase className="mr-2 h-5 w-5 text-accent-foreground" />,
    motivator: <UserIcon className="mr-2 h-5 w-5 text-muted-foreground" />
};

export default function ApprovalPage() {
    const router = useRouter();
    const { toast } = useToast();
    const [unapprovedUsers, setUnapprovedUsers] = useState<User[]>([]);
    const [isMounted, setIsMounted] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [currentUser, setCurrentUser] = useState<User | null>(null);

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (user) => {
            if (user) {
                const userDocRef = doc(db, 'users', user.uid);
                const unsubscribeUser = onSnapshot(userDocRef, (docSnap) => {
                    if (docSnap.exists() && docSnap.data().role === 'admin') {
                        setCurrentUser({ id: docSnap.id, ...docSnap.data() } as User);
                    } else {
                        toast({ variant: 'destructive', title: 'Akses Ditolak', description: 'Hanya admin yang dapat mengakses halaman ini.' });
                        router.push('/');
                    }
                    setIsMounted(true);
                });
                return () => unsubscribeUser();
            } else {
                router.push('/login');
            }
        });
        return () => unsubscribe();
    }, [router, toast]);
    
    useEffect(() => {
        if (currentUser) {
            const usersCollectionRef = collection(db, 'users');
            const q = query(usersCollectionRef, where('approved', '==', false));
            const unsubscribe = onSnapshot(q, (snapshot) => {
                const usersList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as User));
                setUnapprovedUsers(usersList);
                setIsLoading(false);
            });
            return () => unsubscribe();
        }
    }, [currentUser]);

    const handleApprove = async (userId: string) => {
        try {
            const userRef = doc(db, 'users', userId);
            await updateDoc(userRef, { approved: true });
            toast({ title: 'Sukses', description: `Pengguna telah disetujui.` });
        } catch (error) {
            toast({ variant: 'destructive', title: 'Gagal', description: 'Gagal menyetujui pengguna.' });
            console.error(error);
        }
    };
    
    if (!isMounted || isLoading) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
        );
    }

    return (
        <div className="container mx-auto p-4 md:p-8">
             <Button variant="outline" size="sm" className="mb-4" onClick={() => router.push('/')}>
                <ArrowLeft className="mr-2 h-4 w-4" />
                Kembali ke Dashboard
            </Button>
            <Card>
                <CardHeader>
                    <CardTitle>Persetujuan Pengguna</CardTitle>
                    <CardDescription>Setujui pendaftaran pengguna baru agar mereka bisa login.</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="border rounded-md">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Username</TableHead>
                                    <TableHead>Peran</TableHead>
                                    <TableHead className="text-right">Aksi</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {unapprovedUsers.length > 0 ? (
                                    unapprovedUsers.map(user => (
                                        <TableRow key={user.id}>
                                            <TableCell className="font-medium flex items-center">
                                                {roleIcons[user.role as keyof typeof roleIcons] || <UserIcon className="mr-2 h-5 w-5 text-muted-foreground" />}
                                                <span>{user.username}</span>
                                            </TableCell>
                                            <TableCell>
                                                <Badge variant={user.role === 'manager' ? 'secondary' : 'outline'}>
                                                  {user.role.charAt(0).toUpperCase() + user.role.slice(1)}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <Button size="sm" onClick={() => handleApprove(user.id)}>
                                                    <Check className="mr-2 h-4 w-4" />
                                                    Setujui
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                ) : (
                                    <TableRow>
                                        <TableCell colSpan={3} className="h-24 text-center">
                                            Tidak ada pengguna yang menunggu persetujuan.
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
