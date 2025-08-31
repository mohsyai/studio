
"use client";

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import type { User } from '@/lib/types';
import { KeyRound, User as UserIcon } from 'lucide-react';
import Image from 'next/image';

const loginSchema = z.object({
  username: z.string().min(1, 'Username is required'),
  password: z.string().min(1, 'Password is required'),
});

type LoginForm = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);

  const form = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      username: '',
      password: '',
    },
  });

  const onSubmit = (data: LoginForm) => {
    setIsLoading(true);
    // In a real app, you'd fetch this from a server.
    // For now, we use localStorage as a mock database.
    const users: User[] = JSON.parse(localStorage.getItem('motivator-users') || '[]');
    
    // Hardcoded admin user
    if (data.username === 'admin' && data.password === 'veanara') {
      const adminUser = { id: 'admin-user', username: 'admin', role: 'admin', approved: true };
      localStorage.setItem('currentUser', JSON.stringify(adminUser));
      toast({ title: 'Login berhasil!', description: 'Selamat datang, Admin!' });
      router.push('/');
      return;
    }

    const user = users.find(u => u.username === data.username && u.password === data.password);

    if (user) {
      if (user.approved) {
        localStorage.setItem('currentUser', JSON.stringify(user));
        toast({ title: 'Login berhasil!', description: `Selamat datang, ${user.username}!` });
        router.push('/');
      } else {
        toast({
          variant: 'destructive',
          title: 'Login Gagal',
          description: 'Akun Anda belum disetujui oleh admin.',
        });
      }
    } else {
      toast({
        variant: 'destructive',
        title: 'Login Gagal',
        description: 'Username atau password salah.',
      });
    }
    setIsLoading(false);
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <Card className="w-full max-w-sm">
        <CardHeader className="text-center items-center">
          <h1 className="text-2xl font-bold text-primary font-headline tracking-tight mb-2">PROGRAM MALEO</h1>
          <CardTitle className="text-2xl">Login</CardTitle>
          <CardDescription>Masukkan kredensial Anda untuk masuk</CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <FormField
                control={form.control}
                name="username"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Username</FormLabel>
                    <FormControl>
                      <div className="relative">
                        <UserIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input placeholder="Username Anda" {...field} className="pl-9" />
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Password</FormLabel>
                    <FormControl>
                       <div className="relative">
                        <KeyRound className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input type="password" placeholder="Password Anda" {...field} className="pl-9" />
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? 'Loading...' : 'Login'}
              </Button>
            </form>
          </Form>
          <div className="mt-4 text-center text-sm">
            Belum punya akun?{' '}
            <Link href="/register" className="underline">
              Daftar di sini
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
