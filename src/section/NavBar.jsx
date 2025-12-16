import React, { useEffect, useState } from "react";//allows to store and manage state and perfrom side effect like eventlistners or fetching data when the components loads

import { navLinks } from "../constants/index.js";
import { Link } from "react-router-dom";//internal navigation

export const NavBar = () => {
  const [scrolled, setScrolled] = useState(false);
  //defeult value is set as false
  //to detect whether the user has scrolled down the page — will be used to change navbar styling dynamically.

  //checks if the page has been scrolled over 10px, if true updates the scrolled state using setscrolled(isscrolled )
  useEffect(() => {
    const handleScroll = () => {
      const isScrolled = window.scrollY > 10;
      setScrolled(isScrolled);
    };
  
    //adds eventlistener to the scroll even, every time the user scrolls, it runs handleScroll()
    window.addEventListener("scroll", handleScroll);
    //it removes event listner when the component is re-rendered
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);//ensures the effect runs onlyonce

  return (
    /*dynamic classname */
    <header className={`navbar ${scrolled ? "scrolled" : "not-scrolled"}`}> 
    
      <div className="inner">
        <a className="logo" href="#hero">
          CodeCraft
        </a>
        <nav className="desktop gap-10">
          <ul>
            {navLinks.map(({ link, name }) => (
              <li key={name} className="group gap-10">
                <a href={link}>
                  <span>{name}</span>
                  <span className="underline" />
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <a className="contact-btn group gap-10" href="#Contact">
          {/*link to profile page */}
          <Link to="/Profile">
          <div className="inner">
            <span>Profile</span>
          </div>
          </Link>
          <div className="inner">
            <span> contact us </span>
          </div>
        </a>
      </div>
    </header>
  );
};
