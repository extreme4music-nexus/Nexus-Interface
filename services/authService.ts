
import { User, UserRole } from '../types';

const STORAGE_KEY_USERS = 'nexus_users_db';
const STORAGE_KEY_SESSION = 'nexus_session_user';

// Helper to get all users
const getUsers = (): User[] => {
    try {
        const data = localStorage.getItem(STORAGE_KEY_USERS);
        return data ? JSON.parse(data) : [];
    } catch {
        return [];
    }
};

// Helper to save users
const saveUsers = (users: User[]) => {
    localStorage.setItem(STORAGE_KEY_USERS, JSON.stringify(users));
};

export const AuthService = {
    // Check if the system has been initialized with an admin
    hasAdmin: (): boolean => {
        const users = getUsers();
        return users.some(u => u.role === 'admin');
    },

    // Initialize the Admin account (First Run)
    initializeAdmin: (password: string): User => {
        const users = getUsers();
        if (users.some(u => u.role === 'admin')) throw new Error("Admin already exists");

        const adminUser: User = {
            id: 'sys_admin_01',
            email: 'extreme4.music@gmail.com',
            name: 'System Architect',
            role: 'admin',
            passwordHash: btoa(password), // Simple mock hash
            provider: 'email'
        };

        users.push(adminUser);
        saveUsers(users);
        localStorage.setItem(STORAGE_KEY_SESSION, JSON.stringify(adminUser));
        return adminUser;
    },

    login: (email: string, password: string): User => {
        const users = getUsers();
        const user = users.find(u => u.email === email && u.passwordHash === btoa(password));
        
        if (!user) throw new Error("Invalid credentials");
        
        localStorage.setItem(STORAGE_KEY_SESSION, JSON.stringify(user));
        return user;
    },

    register: (email: string, password: string, name: string): User => {
        const users = getUsers();
        if (users.some(u => u.email === email)) throw new Error("User already exists");

        // Automatically grant admin rights to the architect email
        const role: UserRole = email === 'extreme4.music@gmail.com' ? 'admin' : 'user';

        const newUser: User = {
            id: Date.now().toString(),
            email,
            name,
            role, 
            passwordHash: btoa(password),
            provider: 'email'
        };

        users.push(newUser);
        saveUsers(users);
        localStorage.setItem(STORAGE_KEY_SESSION, JSON.stringify(newUser));
        return newUser;
    },

    loginWithGoogle: (): Promise<User> => {
        return new Promise((resolve) => {
            // Simulated delay and success
            setTimeout(() => {
                const users = getUsers();
                // Check if the architect exists, otherwise create them
                const architectEmail = 'extreme4.music@gmail.com';
                let user = users.find(u => u.email === architectEmail);
                
                if (!user) {
                    user = {
                        id: 'google_user_' + Date.now(),
                        email: architectEmail,
                        name: 'System Architect',
                        role: 'admin',
                        provider: 'google'
                    };
                    users.push(user);
                    saveUsers(users);
                } else if (user.role !== 'admin') {
                    // Upgrade to admin if existing but not admin (edge case fix)
                    user.role = 'admin';
                    saveUsers(users.map(u => u.id === user!.id ? user! : u));
                }
                
                localStorage.setItem(STORAGE_KEY_SESSION, JSON.stringify(user));
                resolve(user);
            }, 1000);
        });
    },

    getCurrentUser: (): User | null => {
        try {
            const data = localStorage.getItem(STORAGE_KEY_SESSION);
            return data ? JSON.parse(data) : null;
        } catch {
            return null;
        }
    },

    logout: () => {
        localStorage.removeItem(STORAGE_KEY_SESSION);
    }
};
