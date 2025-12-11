import { useEffect, useState, useCallback } from "react";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { ChevronLeft } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/router";
import { pillarsService, type Pillar } from "@/services/pillarsService";
import { contentTranslationService } from "@/services/contentTranslationService";
import { useI18n } from "@/contexts/I18nContext";
import { Skeleton } from "@/components/ui/skeleton";

export default function PillarsPage() {
  const router = useRouter();
  const { language } = useI18n();
  const [pillars, setPillars] = useState<Pillar[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentSlide, setCurrentSlide] = useState(0);

  // Load pillars from database
  useEffect(() => {
    const loadPillars = async () => {
      try {
        const data = await pillarsService.getAllPillars();
        // Translate pillars based on current language
        const translatedPillars = contentTranslationService.translatePillars(data, language);
        setPillars(translatedPillars);
      } catch (error) {
        console.error("Failed to load pillars:", error);
      } finally {
        setLoading(false);
      }
    };

    loadPillars();
  }, [language]);

  const onClose = useCallback(() => {
    try {
      const startPath = typeof window !== "undefined" ? window.location.pathname : "";
      void router.push("/today");
      setTimeout(() => {
        if (typeof window !== "undefined" && window.location.pathname === startPath) {
          window.location.href = "/today";
        }
      }, 400);
    } catch {
      if (typeof window !== "undefined") {
        window.location.href = "/today";
      }
    }
  }, [router]);

  useEffect(() => {
    if (pillars.length === 0) return;
    
    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % pillars.length);
    }, 5000);
    
    return () => clearInterval(interval);
  }, [pillars.length]);

  // Show loading skeleton while fetching
  if (loading) {
    return (
      <AppLayout hideTopMenu headerBorderless noBottomSafeArea>
        <div className="fixed inset-0 overflow-hidden bg-black">
          <div className="relative z-10 flex flex-col items-center justify-between h-full px-6 py-8 md:py-12">
            <div className="flex-shrink-0 w-full flex justify-center">
              <Skeleton className="h-14 w-64 bg-white/10" />
            </div>
            
            <div className="flex-1 flex flex-col items-center justify-center text-center max-w-3xl space-y-6">
              <Skeleton className="h-24 w-96 bg-white/10" />
              <Skeleton className="h-12 w-[600px] bg-white/10" />
            </div>

            <div className="flex-shrink-0 w-full max-w-md space-y-6">
              <div className="flex items-center justify-center gap-2.5">
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <Skeleton key={i} className="w-3.5 h-3.5 rounded-full bg-white/20" />
                ))}
              </div>
              <Skeleton className="h-14 w-full bg-white/10" />
            </div>
          </div>
        </div>
      </AppLayout>
    );
  }

  // Show message if no pillars found
  if (pillars.length === 0) {
    return (
      <AppLayout hideTopMenu headerBorderless noBottomSafeArea>
        <div className="fixed inset-0 overflow-hidden bg-black flex items-center justify-center">
          <div className="text-center text-white space-y-4">
            <h1 className="text-3xl font-bold">No Pillars Available</h1>
            <p className="text-white/70">Please add pillars in the admin panel</p>
            <Button onClick={onClose} variant="outline" className="text-white border-white/30">
              Go Back
            </Button>
          </div>
        </div>
      </AppLayout>
    );
  }

  const currentPillar = pillars[currentSlide];

  return (
    <AppLayout hideTopMenu headerBorderless noBottomSafeArea>
      <div className="fixed inset-0 overflow-hidden bg-black">
        {/* Background Image with Gradient Overlay */}
        <AnimatePresence mode="wait">
          <motion.div
            key={currentSlide}
            initial={{ opacity: 0, scale: 1.1 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 1.2, ease: "easeInOut" }}
            className="absolute inset-0"
          >
            {((currentPillar as any).cover_image_url || (currentPillar as any).image_url) && (
              <div className="relative w-full h-full">
                <Image
                  src={(currentPillar as any).cover_image_url || (currentPillar as any).image_url}
                  alt={currentPillar.name}
                  fill
                  className="object-cover object-center"
                  priority
                  quality={90}
                />
                {/* Multi-layer gradient overlay for better text readability */}
                <div className="absolute inset-0 bg-gradient-to-b from-black/80 via-black/40 to-black/80" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-transparent" />
              </div>
            )}
            {/* Fallback gradient if no image */}
            {!((currentPillar as any).cover_image_url || (currentPillar as any).image_url) && (
              <div className="absolute inset-0 bg-gradient-to-br from-primary via-secondary to-accent" />
            )}
          </motion.div>
        </AnimatePresence>
        
        {/* Content Container */}
        <div className="relative z-10 flex flex-col items-center justify-between h-full px-6 py-8 md:py-12">
          
          {/* Brand Header with Logo - Top */}
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="flex-shrink-0 w-full flex justify-center"
          >
            <div className="flex items-center gap-4">
              <Image
                src="/TWL-Favicon.svg"
                alt="Thrive Wealthy Life Logo"
                width={48}
                height={48}
                className="w-12 h-12 md:w-14 md:h-14"
                priority
              />
              <h2 className="text-3xl md:text-4xl font-bold text-white tracking-wide">
                Thrive Wealthy Life
              </h2>
            </div>
          </motion.div>

          {/* Main Content - Centered */}
          <div className="flex-1 flex flex-col items-center justify-center text-center max-w-3xl -mt-8">
            <AnimatePresence mode="wait">
              <motion.div
                key={`content-${currentSlide}`}
                initial={{ opacity: 0, y: 40 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -40 }}
                transition={{ duration: 0.8, ease: "easeOut" }}
                className="space-y-6"
              >
                {/* Pillar Name - Main Title */}
                <h1 className="text-5xl md:text-7xl lg:text-8xl font-bold text-white leading-tight tracking-tight">
                  {currentPillar.name}
                </h1>
                
                {/* Subtitle */}
                <p className="text-xl md:text-2xl lg:text-3xl text-white/95 font-light leading-relaxed max-w-2xl mx-auto">
                  {currentPillar.description}
                </p>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Bottom Section - CTA and Navigation */}
          <motion.div 
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.3 }}
            className="flex-shrink-0 w-full max-w-md space-y-6 pb-24"
          >
            {/* Dot Indicators */}
            <div className="flex items-center justify-center gap-2.5">
              {pillars.map((_, index) => (
                <button
                  key={index}
                  onClick={() => setCurrentSlide(index)}
                  className={`transition-all duration-300 rounded-full ${
                    index === currentSlide
                      ? "w-10 h-3.5 bg-white shadow-lg shadow-white/30"
                      : "w-3.5 h-3.5 bg-white/50 hover:bg-white/80"
                  }`}
                  aria-label={`Go to slide ${index + 1}`}
                />
              ))}
            </div>

            {/* CTA Button */}
            <div className="space-y-4">
              <Link href={`/pillars/${currentPillar.slug}`}>
                <Button
                  size="lg"
                  className="w-full h-14 bg-white hover:bg-white/90 text-gray-900 font-bold text-lg shadow-2xl transition-all duration-300 hover:scale-105 hover:shadow-white/20"
                >
                  Explore Pillar
                </Button>
              </Link>
            </div>
          </motion.div>
        </div>

        {/* Back Button - Top Left */}
        <div className="absolute top-0 left-0 right-0 z-50 py-3">
          <div className="max-w-7xl mx-auto flex items-center justify-start px-4 md:px-6">
            <Button
              variant="outline"
              size="icon"
              aria-label="Back"
              type="button"
              onClick={onClose}
              className="h-9 w-9 rounded-full bg-gray-800/80 hover:bg-gray-700 text-white border-gray-700 shadow-md"
            >
              <ChevronLeft className="h-5 w-5" />
            </Button>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}