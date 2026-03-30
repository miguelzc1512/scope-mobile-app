import * as React from 'react';
import { View, Text, TextInput, ScrollView, Pressable, Image, StyleSheet, Platform, ActivityIndicator, TouchableOpacity } from 'react-native';
import { Modal } from '../ui/Modal';
import { Search, Image as ImageIcon, Camera, X, Check } from 'lucide-react-native';
import { LiquidGlass } from '../ui/LiquidGlass';
import { useTheme } from '../../context/ThemeContext';
import { searchPhotos } from '../../services/unsplash';
import { useAppStore } from '../../store/appStore';
import { Group, GroupMember } from '../../types';

interface CreateGroupModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave?: (data: any) => void;
}

const PRESET_IMAGES = [
    'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?q=80&w=500&auto=format&fit=crop', // Beach
    'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?q=80&w=500&auto=format&fit=crop', // Mountains
    'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?q=80&w=500&auto=format&fit=crop', // Paris
    'https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?q=80&w=500&auto=format&fit=crop', // Cinema
    'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?q=80&w=500&auto=format&fit=crop', // Food
    'https://images.unsplash.com/photo-1493238792000-8113da705763?q=80&w=500&auto=format&fit=crop', // Car
];

const PRESET_COLORS = [
    '#000000', // Black
    '#FFFFFF', // White
    '#EF4444', // Red
    '#F97316', // Orange
    '#FACC15', // Yellow
    '#22C55E', // Green
    '#06B6D4', // Teal
    '#3B82F6', // Blue
    '#6366F1', // Indigo
    '#A855F7', // Purple
    '#EC4899', // Pink
    '#64748B', // Slate
];

export function CreateGroupModal({ isOpen, onClose, onSave }: CreateGroupModalProps) {
    const { colors, isDark } = useTheme();
    const [name, setName] = React.useState('');
    const [type, setType] = React.useState('Viaje');
    const [selectedImage, setSelectedImage] = React.useState(PRESET_IMAGES[0]);
    const [searchQuery, setSearchQuery] = React.useState('');
    const [isSearching, setIsSearching] = React.useState(false);
    const [searchResults, setSearchResults] = React.useState<string[]>([]);
    const user = useAppStore(state => state.user);
    const addGroup = useAppStore(state => state.addGroup);
    const groups = useAppStore(state => state.groups);
    const currentPlan = useAppStore(state => state.currentPlan);
    const { PLAN_LIMITS } = require('../../utils/planLimits');

    const handleSearch = async (overrideQuery?: string) => {
        const query = overrideQuery || searchQuery;
        if (!query) return;
        setIsSearching(true);
        try {
            const results = await searchPhotos(query, 9);
            setSearchResults(results);
        } catch (e) {
            console.error(e);
        } finally {
            setIsSearching(false);
        }
    };

    // Auto-search on first load or when chips are clicked
    const searchWithChip = (query: string) => {
        setSearchQuery(query);
        handleSearch(query);
    };

    const handleSave = () => {
        if (!name) return;

        const limit = PLAN_LIMITS[currentPlan].maxGroups;
        if (groups.length >= limit) {
            import('react-native').then(rn => {
                rn.Alert.alert(
                    "Límite alcanzado",
                    `Tu plan ${currentPlan} permite crear un máximo de ${limit} ${limit === 1 ? 'grupo' : 'grupos'}.`
                );
            });
            return;
        }

        // Mobile compatibility: membersDetail includes basic info to avoid profile lookups
        const initialMember: GroupMember = {
            id: user?.uid || '',
            name: user?.displayName || 'Tú',
            initials: (user?.displayName || 'U').substring(0, 2).toUpperCase(),
            role: 'admin'
        };

        const groupData: Group = {
            id: String(Date.now()),
            name,
            type,
            avatar: selectedImage,
            amount: 0,
            members: user?.uid ? [user.uid] : [],
            membersDetail: [initialMember],
            createdAt: new Date().toISOString(),
            createdBy: user?.uid || '',
        };

        if (onSave) {
            onSave(groupData);
        } else {
            addGroup(groupData);
        }

        onClose();
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Nuevo Grupo">
            <View>

                {/* Live Preview Header Card - BLEEDS INTO MODAL PADDING */}
                <View style={[s.previewCard, (selectedImage?.startsWith('#') ?? true) && { backgroundColor: selectedImage || '#6366f1' }]}>
                    {selectedImage && !selectedImage.startsWith('#') && <Image source={{ uri: selectedImage }} style={StyleSheet.absoluteFill} />}
                    <View style={s.previewOverlay} />
                    <View style={s.previewContent}>
                        <View className="bg-white/20 self-start px-3 py-1 rounded-full mb-2">
                            <Text className="text-white text-[8px] font-black uppercase tracking-widest">{type || 'TIPO'}</Text>
                        </View>
                        <Text className="text-white text-3xl font-black tracking-tighter" numberOfLines={2}>
                            {name || 'Nombre del Grupo'}
                        </Text>
                    </View>
                </View>

                {/* Form Content - Respecting standard Modal padding */}
                <View>
                    {/* Form Fields */}
                    <View style={s.fieldGroup}>
                        <Text style={[s.label, { color: isDark ? '#FFFFFF' : '#71717A' }]}>¿Cómo se llama el grupo?</Text>
                        <TextInput
                            style={[s.input, { color: colors.textPrimary, borderBottomColor: isDark ? '#27272A' : '#E4E4E7' }]}
                            placeholder="Ej. Viaje a Japón, Roomies..."
                            placeholderTextColor={isDark ? '#3F3F46' : '#A1A1AA'}
                            value={name}
                            onChangeText={setName}
                            maxLength={25}
                        />
                    </View>

                    <View style={s.fieldGroup}>
                        <Text style={[s.label, { color: isDark ? '#FFFFFF' : '#71717A' }]}>Tipo de Grupo</Text>
                        <ScrollView horizontal showsHorizontalScrollIndicator={false} className="-mx-6 px-6">
                            <View className="flex-row gap-2">
                                {['Viaje', 'Hogar', 'Evento', 'Comida', 'Trabajo', 'Salud', 'Otro'].map((item) => (
                                    <Pressable
                                        key={item}
                                        onPress={() => setType(item)}
                                        style={[
                                            s.typeChip,
                                            { backgroundColor: colors.surface, borderColor: colors.border },
                                            type === item && { backgroundColor: '#FFFFFF', borderColor: '#FFFFFF' }
                                        ]}
                                    >
                                        <Text style={[
                                            s.typeChipText,
                                            { color: isDark ? '#A1A1AA' : '#71717A' },
                                            type === item && { color: '#000000' }
                                        ]}>{item}</Text>
                                    </Pressable>
                                ))}
                            </View>
                        </ScrollView>
                    </View>

                    {/* Image Selector */}
                    <View style={s.fieldGroup}>
                        <Text style={[s.label, { color: isDark ? '#FFFFFF' : '#71717A' }]}>Imagen de Portada</Text>

                        {/* Solid Colors Selection */}
                        <View className="mb-6">
                            <Text style={{ color: isDark ? '#FFFFFF' : '#71717A' }} className="text-[8px] font-black uppercase tracking-[2px] mb-3 px-2">Colores Sólidos</Text>
                            <ScrollView horizontal showsHorizontalScrollIndicator={false} className="-mx-6 px-6" contentContainerStyle={{ paddingVertical: 8 }}>
                                <View className="flex-row gap-4">
                                    {PRESET_COLORS.map((color) => (
                                        <Pressable
                                            key={color}
                                            onPress={() => setSelectedImage(color)}
                                            style={[
                                                s.colorCircle,
                                                { backgroundColor: color },
                                                (color === '#FFFFFF' || color === '#000000') && { borderWidth: 1, borderColor: isDark ? colors.border : '#E4E4E7' },
                                                selectedImage === color && { borderColor: isDark ? '#FFFFFF' : '#000000', borderWidth: 2 }
                                            ]}
                                        />
                                    ))}
                                </View>
                            </ScrollView>
                        </View>

                        {/* Search Bar */}
                        <View style={[s.searchBar, { backgroundColor: isDark ? '#1A1A1A' : '#F4F4F5', borderColor: isDark ? '#27272A' : '#E4E4E7' }]}>
                            <Search color={isDark ? "#71717A" : "#A1A1AA"} size={16} />
                            <TextInput
                                style={[s.searchInput, { color: colors.textPrimary }]}
                                placeholder="Busca una imagen (París, Playa...)"
                                placeholderTextColor={isDark ? '#3F3F46' : '#92929eff'}
                                value={searchQuery}
                                onChangeText={setSearchQuery}
                                onSubmitEditing={() => handleSearch()}
                            />
                            {searchQuery.length > 0 && (
                                <TouchableOpacity
                                    onPress={() => {
                                        setSearchQuery('');
                                        setSearchResults([]);
                                    }}
                                    style={{ padding: 4 }}
                                >
                                    <X color="#71717A" size={16} />
                                </TouchableOpacity>
                            )}
                        </View>

                        {/* Quick Search Chips */}
                        <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mt-4 -mx-6 px-6">
                            <View className="flex-row gap-2">
                                {['Viaje', 'Playa', 'Cena', 'Fiesta', 'Naturaleza', 'Ciudad'].map((chip) => (
                                    <Pressable
                                        key={chip}
                                        onPress={() => searchWithChip(chip)}
                                        style={{ backgroundColor: isDark ? '#1A1A1A' : '#F4F4F5', borderColor: isDark ? '#27272A' : '#E4E4E7' }}
                                        className="px-4 py-2 rounded-full border"
                                    >
                                        <Text style={{ color: isDark ? '#A1A1AA' : colors.textSecondary }} className="text-[10px] font-bold uppercase tracking-widest">{chip}</Text>
                                    </Pressable>
                                ))}
                            </View>
                        </ScrollView>

                        {/* Results / Presets in a Grid */}
                        <View className="mt-6">
                            {isSearching ? (
                                <View className="h-40 items-center justify-center">
                                    <ActivityIndicator color={isDark ? "#FFFFFF" : colors.primary} />
                                </View>
                            ) : (
                                <View style={s.resultsGrid}>
                                    {(searchResults.length > 0 ? searchResults : PRESET_IMAGES).map((img, i) => (
                                        <Pressable
                                            key={i}
                                            onPress={() => setSelectedImage(img)}
                                            style={[s.imageThumbContainer, selectedImage === img && { borderColor: isDark ? '#FFFFFF' : '#000000', borderWidth: 3 }]}
                                        >
                                            <Image source={{ uri: img }} style={s.imageThumb} />
                                            {selectedImage === img && (
                                                <View style={[s.imageCheck, { backgroundColor: isDark ? '#FFFFFF' : '#000000' }]}>
                                                    <Check color={isDark ? "#000000" : "#FFFFFF"} size={12} strokeWidth={4} />
                                                </View>
                                            )}
                                        </Pressable>
                                    ))}
                                </View>
                            )}
                        </View>
                    </View>

                    <View style={{ height: 40 }} />

                    {/* Submit Button */}
                    <TouchableOpacity
                        onPress={handleSave}
                        disabled={!name}
                        activeOpacity={0.8}
                        style={[
                            s.saveBtn,
                            { backgroundColor: isDark ? '#FFFFFF' : '#000000' },
                            !name && { backgroundColor: isDark ? '#1A1A1A' : '#F4F4F5' }
                        ]}
                    >
                        <Text style={[s.saveBtnText, { color: isDark ? '#000000' : '#FFFFFF' }, !name && { color: isDark ? '#71717A' : '#A1A1AA' }]}>CREAR GRUPO</Text>
                    </TouchableOpacity>

                </View>
            </View>
        </Modal>
    );
}

const s = StyleSheet.create({
    previewCard: {
        height: 180,
        marginTop: -8, // Restores the original alignment with the top of the modal
        borderRadius: 32,
        overflow: 'hidden',
        marginBottom: 32,
        backgroundColor: '#1A1A1A',
    },
    previewOverlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0,0,0,0.3)',
    },
    previewContent: {
        flex: 1,
        justifyContent: 'flex-end',
        padding: 24,
    },
    fieldGroup: {
        marginBottom: 28,
    },
    label: {
        color: '#71717A',
        fontSize: 10,
        fontFamily: Platform.OS === 'ios' ? 'System' : 'sans-serif',
        fontWeight: '900',
        textTransform: 'uppercase',
        letterSpacing: 2,
        marginBottom: 12,
        paddingLeft: 4,
    },
    input: {
        color: '#FFFFFF',
        fontSize: 20,
        fontWeight: '700',
        borderBottomWidth: 1,
        borderBottomColor: '#27272A',
        paddingVertical: 12,
        paddingHorizontal: 4,
    },
    typeChip: {
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 14,
        backgroundColor: '#1A1A1A',
        borderWidth: 1,
        borderColor: '#27272A',
    },
    typeChipText: {
        color: '#A1A1AA',
        fontSize: 12,
        fontWeight: '700',
    },
    searchBar: {
        flexDirection: 'row',
        alignItems: 'center',
        borderRadius: 16,
        paddingHorizontal: 16,
        height: 50,
        borderWidth: 1,
    },
    searchInput: {
        flex: 1,
        fontSize: 14,
        fontWeight: '600',
        marginLeft: 12,
    },
    resultsGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        paddingHorizontal: 0,
    },
    imageThumbContainer: {
        width: '31%', // 3-column grid
        aspectRatio: 1,
        borderRadius: 24, // Increased for a more "rounded" look as requested
        overflow: 'hidden',
        borderWidth: 2,
        borderColor: 'transparent',
        marginBottom: 10,
    },
    imageThumb: {
        width: '100%',
        height: '100%',
    },
    imageCheck: {
        position: 'absolute',
        top: 6,
        right: 6,
        width: 20,
        height: 20,
        borderRadius: 10,
        alignItems: 'center',
        justifyContent: 'center',
    },
    saveBtn: {
        borderRadius: 28,
        paddingVertical: 20,
        alignItems: 'center',
        justifyContent: 'center',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 12,
    },
    saveBtnText: {
        fontWeight: '900',
        fontSize: 14,
        letterSpacing: 2,
    },
    colorCircle: {
        width: 32,
        height: 32,
        borderRadius: 16,
        borderWidth: 2,
        borderColor: 'transparent',
    },
});
