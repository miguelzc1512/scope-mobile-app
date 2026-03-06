const UNSPLASH_ACCESS_KEY = process.env.EXPO_PUBLIC_UNSPLASH_ACCESS_KEY || '';
const API_URL = 'https://api.unsplash.com';

export interface UnsplashPhoto {
    id: string;
    urls: {
        regular: string;
        small: string;
        thumb: string;
    };
    user: {
        name: string;
    };
}

export const searchPhotos = async (query: string, perPage: number = 30): Promise<string[]> => {
    try {
        if (!UNSPLASH_ACCESS_KEY) {
            console.warn('Unsplash Access Key not found. Falling back to mock results.');
            return Array.from({ length: perPage }).map((_, i) =>
                `https://images.unsplash.com/photo-${1500000000000 + (i * 100000)}?q=80&w=500&auto=format&fit=crop&sig=${query}-${i}`
            );
        }

        const response = await fetch(
            `${API_URL}/search/photos?query=${encodeURIComponent(query)}&per_page=${perPage}&client_id=${UNSPLASH_ACCESS_KEY}`
        );

        if (!response.ok) {
            throw new Error('Unsplash API error');
        }

        const data = await response.json();
        return data.results.map((photo: UnsplashPhoto) => photo.urls.small);
    } catch (error) {
        console.error('Error fetching from Unsplash:', error);
        // Fallback to mock images on error
        return Array.from({ length: perPage }).map((_, i) =>
            `https://images.unsplash.com/photo-${1500000000000 + (i * 100000)}?q=80&w=500&auto=format&fit=crop&sig=${query}-${i}`
        );
    }
};
