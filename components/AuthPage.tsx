
import React, { useState, useEffect } from 'react';
import { AuthService } from '../services/authService';
import { User } from '../types';
import { Shield, Lock, Mail, User as UserIcon, LogIn, LayoutGrid, CheckCircle } from 'lucide-react';

interface AuthPageProps {
  onLoginSuccess: (user: User) => void;
}

type AuthMode = 'login' | 'register' | 'admin_setup';

const AuthPage: React.FC<AuthPageProps> = ({ onLoginSuccess }) => {
  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    // Check if admin needs setup
    if (!AuthService.hasAdmin()) {
        setMode('admin_setup');
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
        let user: User | undefined;
        
        if (mode === 'admin_setup') {
            user = AuthService.initializeAdmin(password);
        } else if (mode === 'login') {
            user = AuthService.login(email, password);
        } else if (mode === 'register') {
            user = AuthService.register(email, password, name);
        }

        if (user) {
            onLoginSuccess(user);
        }
    } catch (err: any) {
        setError(err.message || "Authentication failed");
    } finally {
        setIsLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
      setIsLoading(true);
      try {
          const user = await AuthService.loginWithGoogle();
          onLoginSuccess(user);
      } catch (e) {
          setError("Google Authentication failed");
          setIsLoading(false);
      }
  };

  return (
    <div className="min-h-screen bg-nexus-900 flex items-center justify-center p-4 relative overflow-hidden">
        {/* Background Effects */}
        <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
            <div className="absolute -top-[20%] -left-[10%] w-[50%] h-[50%] bg-nexus-primary/5 rounded-full blur-[100px]"></div>
            <div className="absolute top-[40%] -right-[10%] w-[40%] h-[40%] bg-nexus-secondary/5 rounded-full blur-[100px]"></div>
        </div>

        <div className="w-full max-w-md z-10">
            <div className="text-center mb-8 animate-in fade-in slide-in-from-top duration-700">
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-nexus-primary to-nexus-secondary flex items-center justify-center shadow-[0_0_30px_rgba(6,182,212,0.3)] mx-auto mb-4">
                    <LayoutGrid className="text-white w-8 h-8" />
                </div>
                <h1 className="font-mono text-2xl font-bold text-gray-100 tracking-wider">NEXUS_OS</h1>
                <p className="text-xs font-mono text-nexus-primary mt-1 tracking-widest uppercase">
                    {mode === 'admin_setup' ? 'System Initialization Required' : 'Secure Identity Uplink'}
                </p>
            </div>

            <div className="bg-nexus-800/50 backdrop-blur border border-nexus-700 p-8 rounded-2xl shadow-2xl relative">
                {mode === 'admin_setup' && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-nexus-alert text-nexus-900 text-[10px] font-bold px-3 py-1 rounded-full flex items-center gap-1">
                        <Shield size={10} /> ADMIN_INIT
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                    {error && (
                        <div className="bg-red-500/10 border border-red-500/30 text-red-400 p-3 rounded text-xs font-mono text-center">
                            {error}
                        </div>
                    )}

                    {mode === 'admin_setup' && (
                        <div className="text-center text-sm text-gray-400 mb-4 font-mono">
                            Welcome, Architect. Please establish the root password for <span className="text-nexus-primary">extreme4.music@gmail.com</span>.
                        </div>
                    )}

                    {(mode === 'register') && (
                        <div className="relative">
                            <UserIcon className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={16} />
                            <input 
                                type="text"
                                placeholder="Display Name"
                                value={name}
                                onChange={e => setName(e.target.value)}
                                className="w-full bg-nexus-900 border border-nexus-700 rounded-lg py-3 pl-10 pr-4 text-gray-200 focus:border-nexus-primary focus:outline-none transition-colors"
                                required
                            />
                        </div>
                    )}

                    {(mode === 'login' || mode === 'register') && (
                        <div className="relative">
                            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={16} />
                            <input 
                                type="email"
                                placeholder="Email Address"
                                value={email}
                                onChange={e => setEmail(e.target.value)}
                                className="w-full bg-nexus-900 border border-nexus-700 rounded-lg py-3 pl-10 pr-4 text-gray-200 focus:border-nexus-primary focus:outline-none transition-colors"
                                required
                            />
                        </div>
                    )}

                    <div className="relative">
                        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={16} />
                        <input 
                            type="password"
                            placeholder={mode === 'admin_setup' ? "Set Root Password" : "Password"}
                            value={password}
                            onChange={e => setPassword(e.target.value)}
                            className="w-full bg-nexus-900 border border-nexus-700 rounded-lg py-3 pl-10 pr-4 text-gray-200 focus:border-nexus-primary focus:outline-none transition-colors"
                            required
                        />
                    </div>

                    <button 
                        type="submit"
                        disabled={isLoading}
                        className="w-full bg-nexus-primary hover:bg-nexus-primary/90 text-nexus-900 font-bold py-3 rounded-lg transition-all flex items-center justify-center gap-2 mt-2"
                    >
                        {isLoading ? <div className="w-4 h-4 border-2 border-nexus-900 border-t-transparent rounded-full animate-spin"></div> : <LogIn size={18} />}
                        {mode === 'login' ? 'ESTABLISH_LINK' : (mode === 'admin_setup' ? 'INITIALIZE_CORE' : 'REGISTER_IDENTITY')}
                    </button>
                </form>

                {mode !== 'admin_setup' && (
                    <>
                        <div className="my-6 flex items-center gap-4">
                            <div className="h-px bg-nexus-700 flex-1"></div>
                            <span className="text-gray-500 text-xs font-mono">OR</span>
                            <div className="h-px bg-nexus-700 flex-1"></div>
                        </div>

                        <button 
                            type="button"
                            onClick={handleGoogleLogin}
                            disabled={isLoading}
                            className="w-full bg-white text-gray-900 font-medium py-3 rounded-lg transition-all flex items-center justify-center gap-2 hover:bg-gray-100"
                        >
                            <svg className="w-5 h-5" viewBox="0 0 24 24">
                                <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                                <path fill="currentColor" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                                <path fill="currentColor" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.26.81-.58z" />
                                <path fill="currentColor" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                            </svg>
                            Continue with Google
                        </button>
                    </>
                )}

                <div className="mt-6 text-center">
                    {mode === 'login' ? (
                        <button onClick={() => setMode('register')} className="text-nexus-primary text-xs hover:underline font-mono">
                            CREATE_NEW_IDENTITY
                        </button>
                    ) : mode === 'register' ? (
                        <button onClick={() => setMode('login')} className="text-nexus-primary text-xs hover:underline font-mono">
                            ACCESS_EXISTING_LINK
                        </button>
                    ) : null}
                </div>
            </div>
            
            <div className="text-center mt-8 text-[10px] text-gray-600 font-mono">
                SECURE_CONNECTION // {mode === 'admin_setup' ? 'ROOT_ACCESS' : 'USER_LEVEL'} // ENCRYPTED
            </div>
        </div>
    </div>
  );
};

export default AuthPage;
