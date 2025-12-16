// App.jsx
import React from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";

import Hero from "./section/Hero.jsx";
import { ShowcaseSection } from "./section/ShowcaseSection.jsx";
import Games from "./section/Games.jsx";
import Contact from "./section/Contact.jsx";

import { NavBar } from "./section/NavBar.jsx";
import CharacterPanel from "./section/CharacterPanel.jsx";
import ContactSection from "./section/Contact_us.jsx";
import Signup from "./section/Signup.jsx";
import Profile from "./section/Profile.jsx";
import LoadingScreen from "./section/LoadingScreen.jsx"; 
import BugBustersArena from "./games/BugBustersArena.jsx";



import BaseDefense3D from "./games/BaseDefense3D.jsx";
import PlatformerQuiz from "./games/PlatformerQuiz.jsx";
const App = () => {
  return (
    <Router>
      <Routes>
        {/* Main landing page */}
        <Route
          path="/"
          element={
            <>
              <NavBar />
              <Hero />
              <ShowcaseSection />
              <Games />
              <Contact />
            </>
          }
        />

        {/* Auth & Profile */}
        <Route path="/Signup" element={<Signup />} />
        <Route path="/Profile" element={<Profile />} />
        <Route path="/ContactSection" element={<ContactSection />} />

        {/* Character panel & loading */}
        <Route path="/CharacterPanel" element={<CharacterPanel />} />
        <Route path="/loading" element={<LoadingScreen />} /> 
        
        <Route path="/PlatformerQuiz" element={<PlatformerQuiz />} />
        <Route path="/BugBustersArena" element={<BugBustersArena />} />
        
        
        
        <Route path="/BaseDefense3D" element={<BaseDefense3D />} />


        

      </Routes>
    </Router>
  );
};

export default App;
