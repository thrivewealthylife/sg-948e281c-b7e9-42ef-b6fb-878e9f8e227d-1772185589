import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion, type Variants } from "framer-motion";
import { Button } from "@/components/ui/button";
import { pillarsService } from "@/services/pillarsService";
import type { Pillar } from "@/services/pillarsService";
import { ArrowRight, Zap, CheckCircle } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { GoogleIcon } from "@/components/ui/google-icon";
import { authService } from "@/services/authService";
import { useToast } from "@/hooks/use-toast";

const pillarImages: { [key: string]: string } = {
  "Master Your Mind": "/1._Master_Your_Mind.webp",
  "Align with Opportunity": "/2._Align_with_Opportunity.webp",
  "Emotional Liberation": "/3._Emotional_Liberation.webp",
  "Belief System Reprogramming": "/4._Belief_System_Reprogramming.webp",
  "Vibrational Alignment": "/5._Vibrational_Alignment.webp",
  "Quantum Manifestation": "/6._Quantum_Manifestation.webp",
};

const OnboardingLayout = ({ children }: { children: React.ReactNode }) => {
    const { toast } = useToast();

    const handleGoogleSignIn = async () => {
        try {
            await authService.signInWithGoogle("/");
        } catch (error) {
            console.error("Google Sign-In failed:", error);
            toast({
                title: "Sign-In Failed",
                description: "Could not sign in with Google. Please try again.",
                variant: "destructive",
            });
        }
    };

    return (
        <div className="min-h-screen bg-background text-foreground">
            <header className="sticky top-0 z-40 w-full border-b bg-background/95 backdrop-blur-sm">
                <div className="container mx-auto flex h-16 items-center justify-between px-4 md:px-6">
                    <Link href="/" className="font-bold text-xl flex items-center gap-2">
                        <Image src="/TWL-Favicon.svg" alt="Thrive Wealthy Life Logo" width={28} height={28} />
                        <span>Thrive Wealthy Life</span>
                    </Link>
                    <div className="hidden md:flex items-center gap-2">
                        <Button variant="outline" onClick={handleGoogleSignIn}>
                            <GoogleIcon className="w-4 h-4 mr-2" />
                            Continue with Google
                        </Button>
                        <Link href="/register" passHref>
                            <Button className="bg-brand-primary hover:bg-brand-primary/90 text-white">Sign Up</Button>
                        </Link>
                        <div className="h-6 border-l mx-2"></div>
                        <Link href="/login" passHref>
                            <Button variant="ghost">Sign In</Button>
                        </Link>
                    </div>
                    <div className="md:hidden">
                         <Link href="/login" passHref>
                            <Button variant="ghost">Sign In</Button>
                        </Link>
                    </div>
                </div>
            </header>
            <main>{children}</main>
            <footer className="py-12 border-t">
                <div className="container mx-auto px-4 md:px-6 text-center text-muted-foreground">
                    <p>© {new Date().getFullYear()} Thrive Wealthy Life. All Rights Reserved.</p>
                    <div className="mt-4 flex justify-center gap-4">
                        <Link href="/terms" className="hover:text-foreground">Terms of Service</Link>
                        <Link href="/privacy" className="hover:text-foreground">Privacy Policy</Link>
                    </div>
                </div>
            </footer>
        </div>
    );
};


export default function OnboardingPage() {
    const [pillars, setPillars] = useState<Pillar[]>([]);
    const { toast } = useToast();

    const handleGoogleSignIn = async () => {
        try {
            await authService.signInWithGoogle("/");
        } catch (error) {
            console.error("Google Sign-In failed:", error);
            toast({
                title: "Sign-In Failed",
                description: "Could not sign in with Google. Please try again.",
                variant: "destructive",
            });
        }
    };

    useEffect(() => {
        pillarsService.getAllPillars().then(setPillars);
    }, []);

    const containerVariants: Variants = {
        hidden: { opacity: 0 },
        visible: {
            opacity: 1,
            transition: {
                staggerChildren: 0.1,
            },
        },
    };

    const itemVariants: Variants = {
        hidden: { y: 20, opacity: 0 },
        visible: {
            y: 0,
            opacity: 1,
            transition: {
                type: "spring",
                stiffness: 100,
            },
        },
    };

    return (
        <OnboardingLayout>
            <section className="py-20 md:py-32 text-center bg-gradient-to-b from-background to-brand-secondary/10">
                <div className="container mx-auto px-4 md:px-6">
                    <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }}>
                        <Badge variant="outline" className="mb-4 border-brand-primary text-brand-primary backdrop-blur-sm">
                            <Zap className="w-4 h-4 mr-2" />
                            Start Your Journey to Abundance
                        </Badge>
                        <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight text-foreground">
                            Unlock Your Potential. <br />
                            Manifest Your Dream Life.
                        </h1>
                        <p className="mt-6 max-w-2xl mx-auto text-lg md:text-xl text-muted-foreground">
                            Thrive Wealthy Life is your personal guide to mastering your mind, aligning with opportunity, and creating a life of limitless abundance.
                        </p>
                        <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
                            <Button size="lg" className="w-full sm:w-auto bg-brand-primary hover:bg-brand-primary/90 text-white shadow-lg" onClick={() => window.location.href='/register'}>
                                Sign Up with Email
                                <ArrowRight className="w-5 h-5 ml-2" />
                            </Button>
                             <Button size="lg" variant="outline" className="w-full sm:w-auto" onClick={handleGoogleSignIn}>
                                <GoogleIcon className="w-5 h-5 mr-3" />
                                Continue with Google
                            </Button>
                        </div>
                        <p className="mt-6 text-sm text-muted-foreground">
                            Already have an account? <Link href="/login" className="font-semibold text-brand-primary hover:underline">Sign In</Link>
                        </p>
                    </motion.div>
                </div>
            </section>

            <section className="py-20 md:py-28">
                <div className="container mx-auto px-4 md:px-6">
                    <div className="text-center mb-12">
                        <h2 className="text-3xl md:text-4xl font-bold">The 6 Pillars of Transformation</h2>
                        <p className="mt-4 max-w-xl mx-auto text-muted-foreground">
                            Our program is built on six foundational pillars designed to create lasting change from the inside out.
                        </p>
                    </div>

                    {pillars.length > 0 ? (
                        <motion.div
                            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"
                            variants={containerVariants}
                            initial="hidden"
                            animate="visible"
                        >
                            {pillars.map((pillar) => (
                                <motion.div key={pillar.id} variants={itemVariants}>
                                    <Card className="h-full overflow-hidden group border-2 hover:border-brand-primary/50 hover:shadow-2xl transition-all duration-300">
                                        <CardContent className="p-0 flex flex-col">
                                            <div className="relative h-48">
                                                <Image
                                                    src={pillarImages[pillar.name] || "/4._Belief_System_Reprogramming.webp"}
                                                    alt={pillar.name}
                                                    layout="fill"
                                                    objectFit="cover"
                                                    className="group-hover:scale-105 transition-transform duration-500"
                                                />
                                                <div className="absolute inset-0 bg-black/30" />
                                                <h3 className="absolute bottom-4 left-4 text-2xl font-bold text-white drop-shadow-md">{pillar.name}</h3>
                                            </div>
                                            <div className="p-6 flex-grow flex flex-col">
                                                <p className="text-muted-foreground flex-grow">{pillar.description}</p>
                                                <div className="mt-4">
                                                    <Button variant="link" className="p-0 h-auto text-brand-primary">
                                                        Learn More <ArrowRight className="w-4 h-4 ml-1" />
                                                    </Button>
                                                </div>
                                            </div>
                                        </CardContent>
                                    </Card>
                                </motion.div>
                            ))}
                        </motion.div>
                    ) : (
                        <p className="text-center">Loading pillars...</p>
                    )}
                </div>
            </section>
            
            <section className="py-20 md:py-28 bg-muted/50">
                <div className="container mx-auto px-4 md:px-6">
                     <div className="text-center mb-12">
                        <h2 className="text-3xl md:text-4xl font-bold">Everything You Need to Thrive</h2>
                        <p className="mt-4 max-w-xl mx-auto text-muted-foreground">
                            A complete toolkit for personal and financial mastery.
                        </p>
                    </div>
                    <div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-8">
                        <div className="space-y-4">
                            <div className="flex items-start gap-4">
                                <CheckCircle className="w-6 h-6 text-green-500 mt-1 flex-shrink-0" />
                                <div>
                                    <h4 className="font-semibold">AI-Powered Coaching</h4>
                                    <p className="text-muted-foreground">Personalized guidance and support on your journey.</p>
                                </div>
                            </div>
                             <div className="flex items-start gap-4">
                                <CheckCircle className="w-6 h-6 text-green-500 mt-1 flex-shrink-0" />
                                <div>
                                    <h4 className="font-semibold">Guided Practices</h4>
                                    <p className="text-muted-foreground">Meditations, affirmations, visualizations, and more.</p>
                                </div>
                            </div>
                        </div>
                         <div className="space-y-4">
                             <div className="flex items-start gap-4">
                                <CheckCircle className="w-6 h-6 text-green-500 mt-1 flex-shrink-0" />
                                <div>
                                    <h4 className="font-semibold">Progress Tracking</h4>
                                    <p className="text-muted-foreground">See your transformation unfold with detailed analytics.</p>
                                </div>
                            </div>
                             <div className="flex items-start gap-4">
                                <CheckCircle className="w-6 h-6 text-green-500 mt-1 flex-shrink-0" />
                                <div>
                                    <h4 className="font-semibold">Community & Support</h4>
                                    <p className="text-muted-foreground">Connect with like-minded individuals on the same path.</p>
                                </div>
                            </div>
                        </div>
                    </div>
                     <div className="mt-12 text-center">
                        <Link href="/register" passHref>
                            <Button size="lg" className="bg-brand-primary hover:bg-brand-primary/90 text-white shadow-lg">
                                Begin Your Transformation Now
                                <ArrowRight className="w-5 h-5 ml-2" />
                            </Button>
                        </Link>
                    </div>
                </div>
            </section>
        </OnboardingLayout>
    );
}
