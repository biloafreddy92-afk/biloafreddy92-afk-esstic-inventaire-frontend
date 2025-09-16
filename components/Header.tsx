/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import React from 'react';
import { ArrowRightOnRectangleIcon } from './icons';
import type { User } from '../types';

interface HeaderProps {
    onLogout: () => void;
    currentUser: User;
}

const Header: React.FC<HeaderProps> = ({ onLogout, currentUser }) => {
    return (
        <header className="bg-white shadow-md z-10">
            <div className="container mx-auto px-6 h-16 flex justify-end items-center">
                <div className="flex items-center space-x-4">
                    <span className="text-sm font-medium text-gray-700 hidden sm:block">{currentUser.email}</span>
                    <button onClick={onLogout} className="flex items-center text-sm text-gray-600 hover:text-blue-600">
                        <ArrowRightOnRectangleIcon className="w-5 h-5 sm:mr-2" />
                        <span className="hidden sm:inline">Déconnexion</span>
                    </button>
                </div>
            </div>
        </header>
    );
};

export default Header;