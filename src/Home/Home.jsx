import { useLocation } from "react-router-dom";
import Header from "../Header/Header";
import Navbar from "../Navbar/Navbar";
import GarageAndYardSales from "../GarageAndYardSales/GarageAndYardSales";
import DownloadApp from "../DownloadApp/DownloadApp";
import FAQAccordion from "../FAQAccordion/FAQAccordion";
import Footer from "../Footer/Footer";
import WorkingSteps from "../WorkingSteps/WorkingSteps";
import BrowseLinks from "../components/BrowseLinks/BrowseLinks";
import FindSalesCta from "../components/FindSalesCta/FindSalesCta";
import SeoHead from "../components/SeoHead/SeoHead";
import HolidayHero from "../components/Holiday/HolidayHero";
import { getSeason } from "../utils/season";

const HERO_BACKGROUND = {
  christmas: "bg-gradient-to-b from-[#DCE7F3] to-[#F7FAFD]",
  newYear: "bg-gradient-to-b from-[#E4EBFA] to-[#FFFAEC]",
};

const FAQ_SCHEMA = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: [
    {
      "@type": "Question",
      name: "How do I post my garage sale?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Open the app, go to My Sale > Add Sale. Enter sale date, time, and address. Create a compelling title, add photos, list featured categories, then hit Publish. Share with friends to maximize visibility.",
      },
    },
    {
      "@type": "Question",
      name: "How do I find sales near me?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Open the Find Sales tab, enable location services, view sales in map or list view. Apply filters by date or category. Save interesting sales and get directions.",
      },
    },
    {
      "@type": "Question",
      name: "Is it free to use the app?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Yes! Browsing garage sales and posting your own sale are both free.",
      },
    },
    {
      "@type": "Question",
      name: "What is the cost to post a sale?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Posting a sale is free. This includes photo uploads, a detailed listing, and local buyer reach.",
      },
    },
  ],
};

const Home = () => {
  const season = getSeason(new Date(), useLocation().search);
  return (
    <div className="min-h-screen">
      <SeoHead
        title="Find Garage & Yard Sale - Discover Local Sales Near You"
        description="Find garage, yard and estate sales near you, with dates, times, addresses and photos. Browsing sales and posting your own are free."
        faqSchema={FAQ_SCHEMA}
      />
      <Navbar />

      {/* Clipped at the screen edge: the carousel's side slides otherwise widen the page
          on phones and push the header's menu button off screen */}
      <section id="home" className={`relative overflow-hidden pt-16 ${HERO_BACKGROUND[season?.key] ?? "bg-white"}`}>
        {season && <HolidayHero season={season} />}
        <div className="relative">
          <Header />
        </div>
      </section>

      <FindSalesCta />

      <section id="how_it_works" className="py-16 md:py-20 bg-white">
        <WorkingSteps />
      </section>

      <section id="why_choose_us" className="py-16 md:py-20 bg-brand-light-border-pink">
        <GarageAndYardSales />
      </section>

      <section id="get_the_app">
        <DownloadApp />
      </section>

      <div className="py-16 md:py-20 bg-white">
        <BrowseLinks />
      </div>

      <section id="faqs" className="py-16 md:py-20 bg-brand-light-border-green">
        <FAQAccordion />
      </section>

      <section id="about_us">
        <Footer />
      </section>
    </div>
  );
};

export default Home;
