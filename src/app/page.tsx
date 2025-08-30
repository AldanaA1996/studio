import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { HeroSection } from '@/components/sections/HeroSection';
import { ServicesSection } from '@/components/sections/ServicesSection';
import { ProfessionalBioSection } from '@/components/sections/ProfessionalBioSection';
import { LocationSection } from '@/components/sections/LocationSection';
import type { AppProps } from 'next/app';
import Head from 'next/head';
import ChatBot from '../../components/ChatBot';
import '../app/globals.css'

export default function HomePage({Component, pageProps}: AppProps) {
  return (
    <div className="flex flex-col min-h-screen bg-background">
      

      <ChatBot />

      <Header />
      <main className="flex-grow">
        <HeroSection />
        <ServicesSection />
        <ProfessionalBioSection />
        <LocationSection />
      </main>
      <Footer />
    </div>
    
  );
}
