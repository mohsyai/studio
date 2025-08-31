
"use client";

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useToast } from '@/hooks/use-toast';
import type { User } from '@/lib/types';
import { Check, ArrowLeft, Shield, Briefcase, User as UserIcon } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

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

    useEffect(() => {
        setIsMounted(true);
        const currentUser = JSON.parse(localStorage.getItem('currentUser') || 'null');
        if (!currentUser || currentUser.role !== 'admin') {
            toast({ variant: 'destructive', title: 'Akses Ditolak', description: 'Hanya admin yang dapat mengakses halaman ini.' });
            router.push('/');
            return;
        }

        const users: User[] = JSON.parse(localStorage.getItem('motivator-users') || '[]');
        setUnapprovedUsers(users.filter(u => !u.approved));
    }, [router, toast]);
    
    const handleApprove = (userId: string) => {
        let users: User[] = JSON.parse(localStorage.getItem('motivator-users') || '[]');
        const userIndex = users.findIndex(u => u.id === userId);

        if (userIndex !== -1) {
            users[userIndex].approved = true;
            localStorage.setItem('motivator-users', JSON.stringify(users));
            setUnapprovedUsers(prev => prev.filter(u => u.id !== userId));
            toast({ title: 'Sukses', description: `User ${users[userIndex].username} telah disetujui.` });
        }
    };
    
    if (!isMounted) {
        return null; // Or loading spinner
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
