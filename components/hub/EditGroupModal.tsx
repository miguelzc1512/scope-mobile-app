import * as React from 'react';
import { View, Text, TextInput, ScrollView, Pressable, Image, StyleSheet, Platform, ActivityIndicator, TouchableOpacity, Alert } from 'react-native';
import { Modal } from '../ui/Modal';
import { Search, Image as ImageIcon, Camera, X, Check, Trash2 } from 'lucide-react-native';
import { searchPhotos } from '../../services/unsplash';
import { useTheme } from '../../context/ThemeContext';

interface EditGroupModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave?: (data: any) => void;
    onDelete?: () => void;
    initialData: {
        name: string;
        type: string;
        avatar: string;
        simplifyDebts?: boolean;
    };
    isGroupSettled: boolean;
    isCreator: boolean;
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

export function EditGroupModal({ isOpen, onClose, onSave, onDelete, initialData, isGroupSettled, isCreator }: EditGroupModalProps) {
    const { colors, isDark } = useTheme();
    const [name, setName] = React.useState(initialData.name);
    const [type, setType] = React.useState(initialData.type);
    const [selectedImage, setSelectedImage] = React.useState(initialData.avatar);
    const [simplifyDebts, setSimplifyDebts] = React.useState(initialData.simplifyDebts ?? false);
    const [searchQuery, setSearchQuery] = React.useState('');
    const [isSearching, setIsSearching] = React.useState(false);
    const [searchResults, setSearchResults] = React.useState<string[]>([]);

    React.useEffect(() => {
        if (isOpen) {
            setName(initialData.name);
            setType(initialData.type);
            setSelectedImage(initialData.avatar);
            setSimplifyDebts(initialData.simplifyDebts ?? false);
        }
    }, [isOpen, initialData]);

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

    const searchWithChip = (query: string) => {
        setSearchQuery(query);
        handleSearch(query);
    };

    const handleSave = () => {
        if (!name) return;
        onSave?.({
            name,
            type,
            avatar: selectedImage,
            simplifyDebts,
        });
        onClose();
    };

    const handleDeletePress = () => {
        if (!isGroupSettled) {
            Alert.alert(
                "Grupo Bloqueado",
                "No puedes eliminar este grupo porque todavía existen gastos pendientes o saldos por liquidar entre los miembros.",
                [{ text: "Entendido", style: "cancel" }]
            );
            return;
        }

        Alert.alert(
            "Eliminar Grupo",
            "¿Estás 100% seguro de eliminar este grupo? Se perderá todo el historial y no se puede deshacer.",
            [
                { text: "Cancelar", style: "cancel" },
                {
                    text: "Eliminar Grupo",
                    style: "destructive",
                    onPress: () => {
                        onDelete?.();
                    }
                }
            ]
        );
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Editar Grupo">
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

                {/* Form Content */}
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

                    {/* Simplify Debts Toggle */}
                    <View style={s.fieldGroup}>
                        <Text style={[s.label, { color: isDark ? '#FFFFFF' : '#71717A' }]}>Configuración de Saldos</Text>
                        <TouchableOpacity
                            activeOpacity={isCreator ? 0.7 : 1}
                            onPress={() => {
                                if (!isCreator) {
                                    Alert.alert('Solo el creador', 'Solo el creador del grupo puede cambiar esta configuración.');
                                    return;
                                }
                                setSimplifyDebts(prev => !prev);
                            }}
                        >
                            <View style={{
                                backgroundColor: isDark ? '#111111' : '#F9F9F9',
                                borderColor: isDark ? '#27272A' : '#E4E4E7',
                                borderRadius: 20,
                                borderWidth: 1,
                                flexDirection: 'row',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                padding: 16,
                                opacity: isCreator ? 1 : 0.6,
                            }}>
                                <View style={{ flex: 1, marginRight: 12 }}>
                                    <Text style={{ color: isDark ? '#FFFFFF' : '#18181B', fontWeight: '800', fontSize: 13 }}>
                                        Simplificar deudas
                                    </Text>
                                    <Text style={{ color: isDark ? '#71717A' : '#A1A1AA', fontSize: 10, marginTop: 3, lineHeight: 14 }}>
                                        {simplifyDebts
                                            ? 'Activo — todos ven el mínimo de transferencias para saldar todo'
                                            : 'Desactivado — se muestran las deudas individuales entre pares'}
                                    </Text>
                                </View>
                                {/* Toggle pill */}
                                <View style={{
                                    width: 46,
                                    height: 26,
                                    borderRadius: 13,
                                    backgroundColor: simplifyDebts ? '#6366f1' : (isDark ? '#27272A' : '#D4D4D8'),
                                    justifyContent: 'center',
                                    paddingHorizontal: 3,
                                    alignItems: simplifyDebts ? 'flex-end' : 'flex-start',
                                }}>
                                    <View style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: '#FFFFFF', shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 3, shadowOffset: { width: 0, height: 1 } }} />
                                </View>
                            </View>
                        </TouchableOpacity>
                        {!isCreator && (
                            <Text style={{ color: isDark ? '#3F3F46' : '#A1A1AA', fontSize: 9, fontWeight: '700', textAlign: 'center', marginTop: 6, letterSpacing: 0.5 }}>
                                SOLO EL CREADOR PUEDE MODIFICAR ESTO
                            </Text>
                        )}
                    </View>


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

                    <View style={{ height: 20 }} />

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
                        <Text style={[s.saveBtnText, { color: isDark ? '#000000' : '#FFFFFF' }, !name && { color: isDark ? '#71717A' : '#A1A1AA' }]}>GUARDAR CAMBIOS</Text>
                    </TouchableOpacity>

                    {/* Delete Button at the Bottom */}
                    <TouchableOpacity
                        onPress={handleDeletePress}
                        activeOpacity={0.8}
                        style={s.deleteBtn}
                    >
                        <View className="flex-row items-center">
                            <Trash2 color={isGroupSettled ? "#F43F5E" : "#3F3F46"} size={16} style={{ marginRight: 8 }} />
                            <Text style={[s.deleteBtnText, !isGroupSettled && { color: '#3F3F46' }]}>ELIMINAR GRUPO</Text>
                        </View>
                    </TouchableOpacity>

                    <View style={{ height: 40 }} />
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
    deleteBtn: {
        paddingVertical: 16,
        alignItems: 'center',
        justifyContent: 'center',
    },
    deleteBtnText: {
        color: '#F43F5E',
        fontWeight: '900',
        fontSize: 12,
        letterSpacing: 1,
    },
    colorCircle: {
        width: 32,
        height: 32,
        borderRadius: 16,
        borderWidth: 2,
        borderColor: 'transparent',
    },
});
