import React, { useState, useEffect, useCallback, useRef } from 'react';

// --- 1. Full Style Directive Data Structure ---
// NOTE: These remain the same. The data structure is used to build the prompt.
const FULL_DIRECTIVES = {
    "[P] CORE RENDERING SETTINGS": {
        "Technical Blueprint Schematic": "Renders the output as a highly detailed Technical Blueprint Schematic. Emphasizes cool blue and white color palette, strict geometric outlines, chamfered edges, and soft, flat cell-shading for depth, perfect for concept design. Crucially: The final output must contain NO labels, NO text, and NO annotations.",
        "Non-Euclidean Hyperrealism": "Applies non-Euclidean geometry and hyperrealistic detail to create a mind-bending, precise render.",
        "Flawless Symmetrical Render": "Generates an image with perfect, flawless bilateral or radial symmetry and high detail.",
        "Absolute Geometrical Symmetry": "Enforces strict, absolute geometrical symmetry across the composition.",
        "Ultra-Detailed Precision Render": "Produces a hyper-detailed photorealistic render, emphasizing minute texture fidelity, exact edges, and sharp focus.",
        "Cinematic Photorealism": "Transforms the image into a cinematic photorealistic masterpiece with ultra-high detail, natural colors, realistic textures, and complex lighting.",
        "Organic Sculptural Flow": "Renders the subject with smooth, continuous, flowing organic forms, like a perfect sculpture.",
        "Authentic Field Capture": "Simulates the look of an authentic, high-quality field photograph or drone capture.",
        "Creative Enhancement & Depth": "Enhances creativity, composition, and visual depth significantly.",
        "Maximum Quality Optimization": "Optimizes all settings for the maximum possible generation quality and fidelity.",
        "Premium Polished Aesthetic": "Applies a premium, highly polished, and sophisticated visual aesthetic.",
        "Professional Grade Composition": "Ensures the image adheres to professional standards of composition and visual balance.",
        "Ultra-High Definition (UHD)": "Requests the highest possible resolution and pixel density for the output.",
        "Textual & Label Refinement": "Improves the clarity and integration of any text or labels present in the image (if applicable).",
        "Seamless Pattern Correction": "Ensures the generated image can be seamlessly tiled as a continuous pattern.",
        "Holographic Cyber-Interface": "Applies an aesthetic of a **floating, futuristic digital window or HUD**. Uses a monochromatic **vibrant neon blue/cyan color palette** on a pure black background. Features clean, glowing lines, precise geometric shapes, grid overlays, and high contrast. Do NOT include any text, labels, or annotations.",
    },
    "[V] ARTISTIC VARIATION & VIEW": {
        "Aesthetic Conceptual Fusion": "Fuses the subject with a specific conceptual aesthetic (e.g., steampunk, cyberpunk).",
        "Hyper-Stylized Artistic Treatment": "Applies a strong, signature artistic style (e.g., Van Gogh, abstract oil painting).",
        "Minimalist Geometric Reduction": "Reduces the subject to its essential, minimalist geometric shapes and forms.",
        "Moody Neon Film Noir": "Applies a stylized Neon Film Noir aesthetic, emphasizing moody, high-contrast lighting, deep shadows, and vibrant neon accents.",
        "Technical Exploded View": "Renders the image as a Technical Exploded View, separating all internal and external components while maintaining accurate relational assembly logic.",
        "Scientific Data Visualization": "Visualizes the subject as a complex scientific data map or technical graph.",
        "Mechanical Facet Cutting": "Renders the subject as if it were carved with clean, mechanical, diamond-like facets.",
        "Retro-Futuristic Digitization": "Gives the output a retro-futuristic, 80s digital vibe (e.g., glowing magenta and blue).",
        "Abstract Vibrant Fluidity": "Applies a style of abstract, vibrant, flowing liquid or gaseous forms.",
        "X-Ray Diagnostic (Level I)": "Generates a basic X-Ray style diagnostic view of the subject.",
        "X-Ray Technical Analysis (Level II)": "Generates a detailed, layered X-Ray technical analysis view.",
        "Vibrant Pop Art Style": "Renders the image in a Vibrant Pop Art style using bright, flat colors, strong contrasts, bold outlines, and Ben-Day dot patterns.",
        "Low-Res Pixel Art Spritesheet": "Converts the subject into a Low-Resolution Pixel Art Spritesheet, suitable for video games with limited color palette and intentional blockiness.",
        "Creative Subject Variation": "Encourages maximal creative interpretation and transformation of the subject.",
        "Bold Vector Graphic": "Renders the subject as a simple, high-impact, bold vector graphic.",
        "Urban Graffiti Street Art": "Applies the rough, colorful, and layered look of urban graffiti.",
        "High-Fidelity Graphite Sketch": "Renders the image as an extremely detailed, photorealistic graphite pencil sketch.",
        "Contour Edge Outline": "Generates the image using only clean, sharp contour edge outlines.",
        "Conceptual Weapon Transformation": "Transforms the subject into a conceptually designed weapon or tool.",
    },
    "[C] COMPOSITION & UTILITY": {
        "Structural Logical Precision": "Ensures all rendered structures and mechanics are logically and physically precise.",
        "Intricate Clockwork Mechanism": "Renders the image as an Intricate Clockwork Mechanism, emphasizing gears, exposed mechanics, perfect symmetry, and brass/copper tones.",
        "Divine Genesis Creation Scene": "Composes the image as a dramatic, mythological creation scene.",
        "Primordial Monumental Form": "Renders the subject as a massive, ancient, and monumental structure.",
        "Epic Legendary Composition": "Renders the image in an Epic Legendary style with heroic, directional lighting, dramatic composition, and awe-inspiring detail.",
        "Aesthetic Composition Combine": "Combines the subject with another image or style as specified by a detailed user prompt (requires Custom Prompt).",
        "Iterative Source Loading": "Uses the previous synthesis output image as a new primary source for subsequent transformations (requires Custom Prompt).",
        "Text Prompt Override": "Overrides preset instructions and guides image generation exclusively according to the detailed Custom Text Prompt.",
        "Selective Color Accent": "Applies selective custom accent colors to specific elements or regions of the image as requested by the user prompt.",
        "Icon Home Screen": "Generates a clean, modern Home Screen Icon based on the primary subject. Emphasizes minimalist design, clear iconography, a vibrant but harmonious color palette, and a shape suitable for a digital interface. Focus on immediate recognition and visual clarity.",
        "Button Layout": "Renders a versatile Button Layout in the aesthetic style of the primary subject. Focuses on interactive design, tactile appearance, clear text or iconography, and a coherent visual theme, suitable for UI/UX elements or interactive mockups.",
        "Template": "Renders a versatile Template layout or structure. Focuses on modular design, placeholder elements for content, a neutral color scheme, and clear organizational principles, suitable for UI/UX wireframing or foundational designs.",
    }
};

const DIRECTIVES_FLAT = Object.values(FULL_DIRECTIVES).reduce((acc, category) => ({ ...acc, ...category }), {});

// --- NEW Backend Endpoint ---
// The frontend now calls the local proxy server instead of the direct Gemini API.
const BACKEND_API_ENDPOINT = "http://localhost:3001/generate-image"; 

// --- Component Definition ---

const App = () => {
    const [basePrompt, setBasePrompt] = useState('');
    const [selectedStyle, setSelectedStyle] = useState('');
    const [base64Image, setBase64Image] = useState(null);
    const [mimeType, setMimeType] = useState(null);
    const [generatedImageSrc, setGeneratedImageSrc] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState(null);
    const [scanlineVisible, setScanlineVisible] = useState(false); 
    
    const fileInputRef = useRef(null);

    // Dynamic checks for button state
    const isReady = base64Image && basePrompt.trim() && selectedStyle && !isLoading;

    // --- Utility Functions ---

    // Converts a File object to a Base64 string
    const fileToBase64 = (file) => {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => {
                const base64Data = reader.result.split(',')[1];
                resolve(base64Data);
            };
            reader.onerror = error => reject(error);
            reader.readAsDataURL(file);
        });
    };

    // Image Upload Handler
    const handleImageUpload = async (event) => {
        const file = event.target.files[0];
        if (file) {
            try {
                if (file.size > 4 * 1024 * 1024) {
                    throw new Error("File size exceeds 4MB limit.");
                }
                
                setBase64Image(await fileToBase64(file));
                setMimeType(file.type);
                setGeneratedImageSrc(null);
                setError(null);
                // Temporarily using URL.createObjectURL for preview
                if(fileInputRef.current) fileInputRef.current.src = URL.createObjectURL(file); 

            } catch (e) {
                setBase64Image(null);
                setMimeType(null);
                setError(`FILE ERROR: ${e.message || 'Failed to load image.'}`);
                if(fileInputRef.current) fileInputRef.current.src = ''; 
            }
        } else {
            setBase64Image(null);
            setMimeType(null);
            if(fileInputRef.current) fileInputRef.current.src = ''; 
        }
    };
    
    // Core API Call Function (Now calling the secure backend proxy)
    const generateImage = useCallback(async () => {
        if (!isReady) return;

        const styleDescription = DIRECTIVES_FLAT[selectedStyle];
        
        setIsLoading(true);
        setError(null);
        setGeneratedImageSrc(null);
        setScanlineVisible(true); 

        const payload = {
            basePrompt: basePrompt,
            selectedStyleDescription: styleDescription,
            base64Image: base64Image,
            mimeType: mimeType
        };

        try {
            // Frontend fetch call now targets the backend server
            const response = await fetch(BACKEND_API_ENDPOINT, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            const result = await response.json();

            if (!response.ok || result.error) {
                throw new Error(result.error || `Server Error: ${response.status}`);
            }

            // The backend returns only the image_data key
            const returnedBase64Data = result.image_data;

            if (returnedBase64Data) {
                setGeneratedImageSrc(`data:image/png;base64,${returnedBase64Data}`);
            } else {
                setError("ERROR: Backend returned successfully but image data was missing.");
            }

        } catch (e) {
            console.error("Image Transformation Failed:", e);
            setError(`ERROR: Transformation failed: ${e.message || 'Check console for details.'}`);
        } finally {
            setIsLoading(false);
            setScanlineVisible(false); 
        }
    }, [isReady, basePrompt, selectedStyle, mimeType, base64Image]);
    
    // --- Main Render (Styling remains the same) ---

    return (
        <div className="w-full min-h-screen bg-black p-4 sm:p-8 flex justify-center items-start relative">
            
            {/* --- DESIGNER AESTHETIC STYLES --- */}
            <style jsx global>{`
                /* Font */
                html, body {
                    font-family: 'Inter', monospace;
                    background-color: #0c0f12; /* Deep gunmetal background */
                }
                
                /* Designer Glow Text - Subtle, high-end illumination */
                .designer-glow-text {
                    text-shadow: 
                        0 0 4px #5e9ce2, /* Soft blue core */
                        0 0 8px rgba(94, 156, 226, 0.4); /* Diffused aura */
                    color: #cffafe; /* Crisp text color */
                }

                /* Global Console Style - Multilayered, polished chassis look */
                .holographic-console {
                    border: 1px solid #5e9ce2;
                    border-radius: 12px;
                    /* Simulating a thick, internal glow and external bevel */
                    box-shadow: 
                        0 0 60px rgba(94, 156, 226, 0.15), /* Wide, atmospheric blue light */
                        inset 0 0 25px rgba(94, 156, 226, 0.2), /* Inner core diffusion */
                        0 10px 30px rgba(0, 0, 0, 0.5); /* Deep external shadow */
                    background: radial-gradient(circle at 50% 50%, #151e28, #0d1721); /* Soft central illumination */
                    color: #e2e8f0;
                    position: relative;
                    transition: box-shadow 0.5s ease;
                }
                .holographic-console:hover {
                    box-shadow: 
                        0 0 80px rgba(94, 156, 226, 0.3),
                        inset 0 0 30px rgba(94, 156, 226, 0.3);
                }

                /* Glitch/Scanline Animation (Subtle Loading Indicator) */
                @keyframes subtle-scanline-anim {
                    0% { transform: translateY(0); opacity: 0.9; }
                    50% { opacity: 0.1; }
                    100% { transform: translateY(100%); opacity: 0.9; }
                }
                .scanline {
                    position: absolute;
                    top: 0;
                    left: 0;
                    width: 100%;
                    height: 2px; /* Very thin scanline */
                    background: linear-gradient(to right, transparent, #5e9ce2, transparent);
                    opacity: 0;
                    animation: subtle-scanline-anim 1.2s infinite linear; 
                    z-index: 10;
                    mix-blend-mode: screen;
                }
                
                /* Button Hover Effect - High-tech, gradient illumination */
                .console-button {
                    border-radius: 6px;
                    transition: all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1);
                    background: linear-gradient(145deg, #5e9ce2, #3b7bb5); /* Default deep blue gradient */
                    box-shadow: 0 4px 10px rgba(0, 0, 0, 0.4);
                }
                .console-button:hover:not(:disabled) {
                    background: linear-gradient(145deg, #74b4ff, #5e9ce2); /* Lighter, more responsive gradient */
                    box-shadow: 0 0 25px #5e9ce2, 0 4px 20px rgba(0, 0, 0, 0.6);
                    transform: translateY(-2px);
                }
                .console-button:disabled {
                    background-color: #1e3a52;
                    color: #5e9ce2;
                    opacity: 0.4;
                    cursor: not-allowed;
                    box-shadow: none;
                }

                /* Custom Select/Input Focus Aesthetic - Crisp outline and background */
                .designer-input {
                    background-color: rgba(2, 6, 23, 0.5); /* Deep transparent blue */
                    border: 1px solid #1e3a52;
                    color: #e2e8f0;
                    backdrop-filter: blur(5px); /* Glassmorphism effect */
                    transition: all 0.2s ease;
                }
                .designer-input:focus {
                    box-shadow: 0 0 0 2px #5e9ce2;
                    border-color: #5e9ce2;
                    background-color: rgba(2, 6, 23, 0.8);
                    outline: none;
                }

                /* Dropdown Options Styling */
                .custom-select-wrapper select option {
                    background-color: #0d1721 !important; 
                    color: #e2e8f0 !important; 
                }
                .custom-select-wrapper select optgroup {
                    font-weight: bold;
                    color: #5e9ce2 !important; 
                    background-color: #1e3a52 !important;
                }
            `}</style>

            <div className="w-full max-w-6xl holographic-console p-6 md:p-10">
                <div className="text-center mb-6">
                    {/* Header */}
                    <h1 className="text-4xl font-extrabold uppercase tracking-widest text-cyan-400 designer-glow-text">
                        Typeless Pro AI v6.9
                    </h1>
                    <p className="text-sm opacity-75 mt-1 text-gray-400 tracking-wider">
                        ADVANCED IMAGE-TO-IMAGE TRANSFORMATION CONSOLE
                    </p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
                    
                    {/* --- LEFT COLUMN: DATA INPUT PANEL (FROSTED GLASS EFFECT) --- */}
                    <div className="lg:col-span-1 p-6 rounded-lg designer-input">
                        
                        <h2 className="text-xl font-bold uppercase mb-5 tracking-wider designer-glow-text">
                            // INPUT PARAMETERS
                        </h2>
                        
                        {/* 1. Image Upload */}
                        <div className="mb-6">
                            <label className="block text-xs font-semibold uppercase tracking-widest text-gray-300 mb-2">
                                1. SOURCE DATA STREAM
                            </label>
                            <input type="file" id="image-upload" accept="image/png, image/jpeg" className="hidden" onChange={handleImageUpload} />
                            
                            <label htmlFor="image-upload" className="flex items-center justify-center p-3 cursor-pointer transition duration-300 text-sm border border-dashed border-gray-600 hover:border-5e9ce2 rounded-md designer-input"
                                   style={{ backgroundColor: 'rgba(94, 156, 226, 0.1)' }}>
                                {base64Image ? "RE-TRANSFER DATA PACKET (CLICK)" : "INITIATE TRANSFER (MAX 4MB)"}
                            </label>
                            
                            {/* Preview/Status Bar */}
                            <div className="mt-3 flex justify-between items-center text-xs opacity-80">
                                <span className={base64Image ? "text-green-400" : "text-gray-400"}>
                                    {base64Image ? "STATUS: DATA PACKET LOCKED" : "STATUS: AWAITING INPUT"}
                                </span>
                                <div className="w-16 h-12 border border-5e9ce2 p-0.5 flex-shrink-0 shadow-lg" style={{backgroundColor: '#0a0d10'}}>
                                    <img 
                                        ref={fileInputRef} 
                                        className="w-full h-full object-cover" 
                                        alt="Source Preview" 
                                        src={base64Image ? fileInputRef.current?.src : "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0BMVEUAAAD///+x314pAAAADklEQVQI12NgYAAAAAIAAkPBfB4AAAAASUVORK5CYII="} 
                                    />
                                </div>
                            </div>
                        </div>

                        {/* 2. Text Prompt Input */}
                        <div className="mb-4">
                            <label htmlFor="base-prompt" className="block text-xs font-semibold uppercase tracking-widest text-gray-300 mb-2">
                                2. TRANSFORMATION QUERY (TEXT)
                            </label>
                            <input
                                type="text"
                                id="base-prompt"
                                placeholder="Describe the desired transformation..."
                                value={basePrompt}
                                onChange={(e) => setBasePrompt(e.target.value)}
                                className="w-full p-2 rounded-md designer-input"
                            />
                        </div>


                        {/* 3. Style Directive Dropdown */}
                        <div className="mb-4">
                            <label htmlFor="style-dropdown" className="block text-xs font-semibold uppercase tracking-widest text-gray-300 mb-2">
                                3. AESTHETIC DIRECTIVE CATALOGUE
                            </label>
                            <div className="custom-select-wrapper relative">
                                <select 
                                    id="style-dropdown" 
                                    value={selectedStyle}
                                    onChange={(e) => setSelectedStyle(e.target.value)}
                                    className="block w-full appearance-none py-3 px-4 pr-8 text-base rounded-md designer-input">
                                    <option value="" disabled>— SELECT HIGH-IMPACT AESTHETIC —</option>
                                    {Object.entries(FULL_DIRECTIVES).map(([category, directives]) => (
                                        <optgroup key={category} label={category}>
                                            {Object.keys(directives).map(title => (
                                                <option key={title} value={title}>{title}</option>
                                            ))}
                                        </optgroup>
                                    ))}
                                </select>
                            </div>
                        </div>

                        {/* Directive Description */}
                        {selectedStyle && (
                            <div className="mt-5 p-4 border-l-4 border-5e9ce2 rounded-r-md text-sm italic text-gray-300" 
                                 style={{ background: 'rgba(94, 156, 226, 0.15)', boxShadow: 'inset 0 0 10px rgba(94, 156, 226, 0.1)' }}>
                                <p>{DIRECTIVES_FLAT[selectedStyle].replace(/\*\*/g, '')}</p>
                            </div>
                        )}

                        {/* Generate Button */}
                        <button 
                            onClick={generateImage}
                            disabled={!isReady}
                            className={`w-full mt-8 flex items-center justify-center font-extrabold uppercase py-4 px-4 text-white shadow-xl console-button`}
                        >
                            {isLoading ? (
                                <span className="flex items-center text-lg">
                                    <svg className="animate-spin h-5 w-5 mr-3 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                                    DATA SYNTHESIS INITIATED...
                                </span>
                            ) : (
                                <span className="text-lg">
                                    EXECUTE VISUALIZATION SEQUENCE (via Proxy)
                                </span>
                            )}
                        </button>
                    </div>

                    {/* --- RIGHT COLUMN: VISUALIZATION OUTPUT SCREEN --- */}
                    <div className="lg:col-span-2 relative p-6 rounded-lg" 
                         style={{ background: '#0a0d10', border: '1px solid #1e3a52', boxShadow: 'inset 0 0 15px rgba(94, 156, 226, 0.1)', minHeight: '500px' }}>

                        <h2 className="text-xl font-bold uppercase mb-4 tracking-wider designer-glow-text">
                            // REAL-TIME VISUALIZATION FEED
                        </h2>

                        {/* Scanline Effect Overlay (Subtle Loading) */}
                        {scanlineVisible && <div className="scanline"></div>}

                        {/* Display Area */}
                        <div className="flex items-center justify-center bg-black w-full aspect-square relative border border-gray-700 rounded-md"
                             style={{boxShadow: 'inset 0 0 25px rgba(94, 156, 226, 0.1)'}}>
                            
                            {/* Loading Indicator */}
                            {isLoading && (
                                <div className="absolute inset-0 flex flex-col items-center justify-center p-12 bg-black bg-opacity-95">
                                    <svg className="animate-spin h-16 w-16 mb-6" style={{ color: '#5e9ce2' }} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                    </svg>
                                    <p className="font-extrabold text-xl text-5e9ce2 designer-glow-text">
                                        PROCESSING // KERNEL 0xFA
                                    </p>
                                    <p className="text-sm opacity-60 mt-2 text-gray-400">
                                        COMPILING IMAGE-TO-IMAGE MATRIX. ESTIMATED WAIT: 15 SECONDS.
                                    </p>
                                </div>
                            )}

                            {/* Error Message */}
                            {error && (
                                <div className="absolute inset-0 flex items-center justify-center p-8 bg-red-900 bg-opacity-80 border-4 border-red-500 rounded-md shadow-xl">
                                    <p className="font-semibold text-red-300 text-center text-lg tracking-widest">
                                        FATAL ERROR // ACCESS VIOLATION: {error}
                                    </p>
                                </div>
                            )}

                            {/* Generated Image */}
                            {generatedImageSrc ? (
                                <img 
                                    src={generatedImageSrc} 
                                    className="w-full h-full object-contain rounded-sm" 
                                    alt="Generated AI Image" 
                                />
                            ) : (
                                // Initial State Placeholder
                                <div className={`w-full h-full flex items-center justify-center text-center ${isLoading || error ? 'hidden' : ''} text-gray-600`}>
                                    <p className="text-3xl font-light opacity-50 tracking-widest">
                                        [VISUAL FEED STANDBY]
                                    </p>
                                </div>
                            )}
                        </div>

                    </div>
                </div>
            </div>
        </div>
    );
};

export default App;

