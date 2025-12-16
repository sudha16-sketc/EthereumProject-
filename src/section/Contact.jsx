import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import "../section/contact.css";


const Contact = () => {
 

    return (
       <div>
         <section id="Contact" className="contact-section">
        <p>join CodeCraft</p>
        <h1>STAY UPDATED WITH ALL THE LATEST NEWS</h1>
        <Link to="/ContactSection">
              <button>CONTACT</button>
            </Link>
        <img className="img1" src="img/Tanjiro.jpeg" alt="contact" />
        <img className="img2" src="img/contact2img.jpeg" alt="contact-2" />
        
      </section>
       </div>
    );
};

export default Contact;