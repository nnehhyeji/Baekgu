import React, { createContext, useContext, useState } from 'react';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
    // Mock User State. In real app, check localStorage or API.
    const [user, setUser] = useState(null);

    const login = (nickname) => {
        // [Frontend Simulation]
        // 백엔드 연결 전까지 프론트엔드 개발을 위해 "가짜 로그인"을 수행합니다.
        // 나중에는 이 부분에 axios.post('/api/login') 코드가 들어갑니다.
        setUser({ nickname });
    };

    const logout = () => {
        setUser(null);
    };

    return (
        <AuthContext.Provider value={{ user, login, logout }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};
