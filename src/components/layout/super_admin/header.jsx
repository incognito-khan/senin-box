import { getSignedUrlBatched } from "@/lib/signedUrlBatcher";
import { ShieldCheck, Sun, Moon, Bell, Settings, MoreVertical, LayoutDashboard, ArrowLeft } from 'lucide-react'
import React, { useState, useEffect } from 'react'
import Link from 'next/link'
import { useTheme } from 'next-themes'
import { useAppSelector, useAppDispatch } from '@/store/hooks'
import Image from 'next/image'
import { useRouter, usePathname } from 'next/navigation'
import { logout } from '@/store/slices/authSlice'

export default function SuperAdminHeader() {
    const dispatch = useAppDispatch();
    const router = useRouter();
    const pathname = usePathname();
    const { theme, setTheme } = useTheme()
    const { user: currentUser, isLoading: authLoading } = useAppSelector((state) => state.auth);
    const [isScrolled, setIsScrolled] = useState(false)
    const [profilePictureLoading, setProfilePictureLoading] = useState(true)
    const [signedProfilePictureUrl, setSignedProfilePictureUrl] = useState(null)

    const toggleTheme = () => {
        setTheme(theme === "dark" ? "light" : "dark")
    }

    const navLinks = [
        { name: 'Overview', href: '/SUPER_ADMIN' },
        { name: 'Audit Logs', href: '/SUPER_ADMIN/audit-logs' },
        { name: 'Feedbacks', href: '/SUPER_ADMIN/feedbacks' },
        { name: 'Settings', href: '/SUPER_ADMIN/settings' },
    ];

    const isActive = (href) => {
        if (href === '/SUPER_ADMIN' && pathname === '/SUPER_ADMIN') return true;
        if (href !== '/SUPER_ADMIN' && pathname.startsWith(href)) return true;
        return false;
    };

    useEffect(() => {
        const handleScroll = () => {
            setIsScrolled(window.scrollY > 20)
        }
        window.addEventListener("scroll", handleScroll)
        return () => window.removeEventListener("scroll", handleScroll)
    }, [])

    useEffect(() => {
        const generateSignedUrl = async () => {
            if (currentUser?.profile_picture) {
                setProfilePictureLoading(true)
                try {
                    let fileKey = currentUser.profile_picture;
                    if (fileKey.includes("contabostorage.com")) {
                        const urlParts = fileKey.split("/seninbox/");
                        if (urlParts.length > 1) fileKey = urlParts[1];
                    }
                    const signedUrl = await getSignedUrlBatched(fileKey);
                    setSignedProfilePictureUrl(signedUrl)
                } catch (error) {
                    console.error("Error generating signed URL:", error)
                } finally {
                    setProfilePictureLoading(false)
                }
            } else {
                setSignedProfilePictureUrl(null)
                setProfilePictureLoading(false)
            }
        }
        generateSignedUrl()
    }, [currentUser?.profile_picture])

    const handleLogout = () => {
        dispatch(logout())
        router.push("/login")
    }

    const handleProfileClick = () => {
        router.push("/SUPER_ADMIN/profile")
    }

    return (
        <header
            className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${isScrolled
                ? "py-3 bg-background/60 backdrop-blur-xl border-b border-border/50"
                : "py-6 bg-transparent"
                }`}
        >
            <div className="max-w-[1720px] mx-auto px-6 flex items-center justify-between">
                <div className="flex items-center gap-8">
                    <div className="flex items-center gap-4 group">
                        <div className="w-10 h-10 bg-button rounded-xl flex items-center justify-center shadow-lg shadow-button/30 group-hover:rotate-6 transition-transform">
                            <ShieldCheck className="text-white w-6 h-6" />
                        </div>
                        <div>
                            <h1 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
                                SUPER<span className="text-button">ADMIN</span>
                                <span className="text-[10px] px-2 py-0.5 bg-button/20 text-button rounded-full font-medium tracking-normal border border-button/30">
                                    SYSTEM v2.0
                                </span>
                            </h1>
                        </div>
                    </div>

                    <div className="w-px h-6 bg-border hidden lg:block" />

                    {/* Desktop Back Button */}
                    <Link 
                        href="/dashboard"
                        className="hidden lg:flex items-center gap-2.5 px-4 py-2 bg-secondary/50 hover:bg-secondary border border-border rounded-xl text-xs font-bold transition-all text-secondary-foreground hover:text-foreground group"
                    >
                        <ArrowLeft size={16} className="group-hover:-translate-x-1 transition-transform text-button" />
                        Main Dashboard
                    </Link>

                    {/* Mobile Back Button */}
                    <Link 
                        href="/dashboard"
                        className="flex lg:hidden items-center justify-center w-10 h-10 bg-secondary/50 hover:bg-secondary border border-border rounded-xl text-secondary-foreground hover:text-foreground transition-all group"
                        aria-label="Back to Dashboard"
                    >
                        <ArrowLeft size={18} className="group-hover:-translate-x-1 transition-transform text-button" />
                    </Link>
                </div>


                <div className="hidden md:flex items-center gap-8">
                    <nav className="flex items-center gap-8">
                        {navLinks.map((link) => (
                            <Link 
                                key={link.name} 
                                href={link.href} 
                                className={`text-sm font-semibold transition-all duration-300 relative group truncate ${
                                    isActive(link.href) 
                                        ? "text-button" 
                                        : "text-secondary-foreground/60 hover:text-foreground"
                                }`}
                            >
                                {link.name}
                                {isActive(link.href) && (
                                    <span className="absolute -bottom-1 left-0 w-full h-0.5 bg-button rounded-full animate-in fade-in slide-in-from-left-2" />
                                )}
                            </Link>
                        ))}
                    </nav>
                    <div className="w-px h-4 bg-border" />
                    <div className="flex items-center gap-4">
                        {/* Theme Toggle Button */}
                        <button
                            onClick={toggleTheme}
                            className="p-2.5 rounded-xl bg-secondary/50 border border-border text-foreground hover:bg-secondary transition-all group"
                            aria-label="Toggle theme"
                        >
                            {theme === "dark" ? (
                                <Sun size={20} className="group-hover:rotate-45 transition-transform" />
                            ) : (
                                <Moon size={20} className="group-hover:-rotate-12 transition-transform" />
                            )}
                        </button>

                        <button className="p-2 text-secondary-foreground hover:text-foreground transition-colors relative group">
                            <Bell size={20} />
                            <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full border-2 border-background" />
                        </button>
                        <Link href="/SUPER_ADMIN/settings" className="p-2 text-secondary-foreground hover:text-foreground transition-colors group">
                            <Settings size={20} className="group-hover:rotate-90 transition-transform duration-500" />
                        </Link>
                        <div 
                            onClick={handleProfileClick}
                            className="flex items-center gap-3 pl-2 group cursor-pointer"
                        >
                            <div className="w-9 h-9 rounded-full bg-secondary border border-border flex items-center justify-center overflow-hidden ring-2 ring-transparent group-hover:ring-button/50 transition-all">
                                {profilePictureLoading ? (
                                    <div className="w-4 h-4 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
                                ) : signedProfilePictureUrl ? (
                                    <Image
                                        src={signedProfilePictureUrl}
                                        alt="Admin"
                                        width={36}
                                        height={36}
                                        className="w-full h-full object-cover"
                                    />
                                ) : (
                                    <div className="w-full h-full bg-linear-to-br from-button to-primary flex items-center justify-center text-xs font-bold text-white">
                                        {currentUser?.first_name ? currentUser.first_name.charAt(0) : 'SA'}
                                    </div>
                                )}
                            </div>
                            <div className="hidden lg:block leading-none">
                                <p className="text-sm font-semibold text-foreground">
                                    {currentUser?.first_name ? `${currentUser.first_name} ${currentUser.last_name}` : "Super Admin"}
                                </p>
                                <p className="text-[10px] text-secondary-foreground/60 mt-1">
                                    {"Super Admin"}
                                </p>
                            </div>
                        </div>
                    </div>
                </div>

                <button className="md:hidden p-2 text-foreground">
                    <MoreVertical />
                </button>
            </div>
        </header>
    )
}

