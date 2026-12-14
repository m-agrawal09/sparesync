import React, { useState, useEffect } from "react";
import Layout from "./Layout";
import { useLanguage } from "./LanguageContext";
import "../styles/Analysis.css";

// Import local images
import BusStop from "../styles/Bus Stop.jpg";
import TrafficHeatmap from "../styles/Traffic Heatmap.png";

export default function Analysis() {
  const { language } = useLanguage();
  const images = [BusStop, TrafficHeatmap];
  const [currentIndex, setCurrentIndex] = useState(0);

  // Auto-switch images every 3 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % images.length);
    }, 3000); // 3 seconds
    return () => clearInterval(interval);
  }, [images.length]);

  return (
    <Layout logoSrc="/SpareSync%20Industrial%20Inventory%20Logo.png">
      <div className="analysis-container">
        <h2 className="analysis-title">Industrial Zone Demand and Logistics Analysis</h2>

        <div className="slideshow-container">
          <img
            src={images[currentIndex]}
            alt={`Slideshow ${currentIndex + 1}`}
            className="slideshow-image"
          />
        </div>
      </div>
    </Layout>
  );
}
