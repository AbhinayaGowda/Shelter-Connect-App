# **App Name**: ShelterConnect PWA

## Core Features:

- User Mode Shelter Discovery: Allows users to find nearby shelters based on filters such as gender, age group, accessibility needs, and pet-friendliness. Static offline map with shelter pins provides spatial context without API calls. Includes 'Emergency Share' via WhatsApp/SMS with offline last updated status.
- Agent Mode Assistance: Enables NGO workers to assist people without phones. Includes form for person type, special needs, and location.  Provides emergency allocation option and generates OTC token.
- Shelter Mode Management: Allows shelter staff to manage arrivals via OTC, increment bed counts, manually verify arrivals, and auto-expire tokens, all working offline.
- Emergency Mode Activation: Simplifies the UI, shows only nearest shelters, provides large buttons for navigation and sharing, and displays live feedback on Bluetooth token hopping.
- Bluetooth Dead-Zone Simulation: Simulates Bluetooth packet hopping to relay shelter information offline with live progress. Employs emergency packet priority. SMS Fallback with pre-filled message is triggered in the event of excessive hops. Not a real Bluetooth hardware integration, instead providing system resilience demonstration in connectivity-deprived environments.  A tool decides when the fallback should happen. This visualization and underlying logic, enhances user trust.
- Local Storage Persistence: Utilizes localStorage for persistent data storage to enable a fully offline-first experience, especially regarding shelter data, occupancy changes, OTC tokens, language preference, and emergency mode status. It is intended to provide constant access and ensure system resilience.
- Emergency Mode UI Simplification: When activated (automatically or manually) provides larger touch targets and high contrast colors

## Style Guidelines:

- Primary color: Dark Blue (#1A237E) evoking trust, stability and safety. This contrasts well with a light background, supporting readability and visual accessibility.
- Background color: Very light blue (#E8EAF6). This near-white provides excellent contrast for dark text, supporting usability in low-light conditions while maintaining a sense of calmness and safety.
- Accent color: Warm Orange (#FF5722), approximately 30 degrees to the 'left' of dark blue, is for highlighting CTAs and important information, providing contrast.
- Font pairing: 'Poppins' (sans-serif) for headlines and 'PT Sans' (sans-serif) for body. 'Poppins' will provide a precise, fashionable, contemporary feel, while 'PT Sans' offers a bit more warmth and readability.
- Use clear, recognizable icons with text labels for shelters and amenities, focusing on high contrast and accessibility.
- Mobile-first, responsive design with a clear hierarchy. Use of cards to display shelter information with easily identifiable elements.
- Subtle animations and transitions to provide feedback, such as highlighting selected shelters and relay nodes during emergency allocations.