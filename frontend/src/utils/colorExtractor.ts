import ColorThief from 'colorthief';

export interface ExtractedColors {
  primary: string;
  secondary: string;
  accent: string;
}

export interface ColorPalette {
  primary: string;
  secondary: string;
  accent: string;
}

/**
 * Extract dominant colors from an image
 * Returns primary, secondary, and accent colors in hex format
 */
export async function extractColorsFromImage(imageUrl: string): Promise<ExtractedColors> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    
    img.onload = () => {
      try {
        const colorThief = new ColorThief();
        const palette = colorThief.getPalette(img, 5); // Get 5 colors
        
        if (!palette || palette.length < 3) {
          // Fallback to default colors
          resolve({
            primary: '#ff006e',
            secondary: '#8338ec',
            accent: '#3a86ff',
          });
          return;
        }
        
        // Convert RGB arrays to hex
        const rgbToHex = (r: number, g: number, b: number): string => {
          return '#' + [r, g, b].map(x => {
            const hex = x.toString(16);
            return hex.length === 1 ? '0' + hex : hex;
          }).join('');
        };
        
        // Use the most vibrant colors
        const primary = rgbToHex(palette[0][0], palette[0][1], palette[0][2]);
        const secondary = rgbToHex(palette[1][0], palette[1][1], palette[1][2]);
        const accent = rgbToHex(palette[2][0], palette[2][1], palette[2][2]);
        
        resolve({ primary, secondary, accent });
      } catch (error) {
        // Fallback to default colors on error
        resolve({
          primary: '#ff006e',
          secondary: '#8338ec',
          accent: '#3a86ff',
        });
      }
    };
    
    img.onerror = () => {
      reject(new Error('Failed to load image'));
    };
    
    img.src = imageUrl;
  });
}

/**
 * Extract all color palettes from an image
 * Returns multiple color palettes for carousel display
 */
export async function extractAllColorPalettes(imageUrl: string): Promise<ColorPalette[]> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    
    img.onload = () => {
      try {
        const colorThief = new ColorThief();
        const palette = colorThief.getPalette(img, 15); // Get 15 colors for more combinations
        
        if (!palette || palette.length < 3) {
          resolve([{
            primary: '#ff006e',
            secondary: '#8338ec',
            accent: '#3a86ff',
          }]);
          return;
        }
        
        const rgbToHex = (r: number, g: number, b: number): string => {
          return '#' + [r, g, b].map(x => {
            const hex = x.toString(16);
            return hex.length === 1 ? '0' + hex : hex;
          }).join('');
        };
        
        // Generate color palettes by grouping colors in sets of 3
        const palettes: ColorPalette[] = [];
        for (let i = 0; i < palette.length - 2; i += 3) {
          palettes.push({
            primary: rgbToHex(palette[i][0], palette[i][1], palette[i][2]),
            secondary: rgbToHex(palette[i + 1]?.[0] || palette[i][0], palette[i + 1]?.[1] || palette[i][1], palette[i + 1]?.[2] || palette[i][2]),
            accent: rgbToHex(palette[i + 2]?.[0] || palette[i][0], palette[i + 2]?.[1] || palette[i][1], palette[i + 2]?.[2] || palette[i][2]),
          });
        }
        
        // Ensure at least one palette
        if (palettes.length === 0) {
          palettes.push({
            primary: rgbToHex(palette[0][0], palette[0][1], palette[0][2]),
            secondary: rgbToHex(palette[1]?.[0] || palette[0][0], palette[1]?.[1] || palette[0][1], palette[1]?.[2] || palette[0][2]),
            accent: rgbToHex(palette[2]?.[0] || palette[0][0], palette[2]?.[1] || palette[0][1], palette[2]?.[2] || palette[0][2]),
          });
        }
        
        resolve(palettes);
      } catch (error) {
        // Fallback to default colors on error
        resolve([{
          primary: '#ff006e',
          secondary: '#8338ec',
          accent: '#3a86ff',
        }]);
      }
    };
    
    img.onerror = () => {
      reject(new Error('Failed to load image'));
    };
    
    img.src = imageUrl;
  });
}

/**
 * Extract colors from a File object (for file uploads)
 */
export async function extractColorsFromFile(file: File): Promise<ExtractedColors> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    
    reader.onload = async (e) => {
      try {
        const imageUrl = e.target?.result as string;
        const colors = await extractColorsFromImage(imageUrl);
        resolve(colors);
      } catch (error) {
        reject(error);
      }
    };
    
    reader.onerror = () => {
      reject(new Error('Failed to read file'));
    };
    
    reader.readAsDataURL(file);
  });
}

/**
 * Extract all color palettes from a File object (for file uploads)
 */
export async function extractAllColorPalettesFromFile(file: File): Promise<ColorPalette[]> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    
    reader.onload = async (e) => {
      try {
        const imageUrl = e.target?.result as string;
        const palettes = await extractAllColorPalettes(imageUrl);
        resolve(palettes);
      } catch (error) {
        reject(error);
      }
    };
    
    reader.onerror = () => {
      reject(new Error('Failed to read file'));
    };
    
    reader.readAsDataURL(file);
  });
}