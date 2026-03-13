import * as React from 'react';
import { View, Text, ScrollView, Pressable, Image, ActivityIndicator, Alert } from 'react-native';
import { Receipt, Users, Calendar, Banknote, Edit3, Trash2, CreditCard, Camera, CheckCircle2, Clock, Eye, AlertCircle, Download } from 'lucide-react-native';
import { Modal } from '../ui/Modal';
import { LiquidGlass } from '../ui/LiquidGlass';
import { formatCurrency } from '../../utils/currency';
import { useTheme } from '../../context/ThemeContext';
import * as ImagePicker from 'expo-image-picker';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { doc, updateDoc } from 'firebase/firestore';
import { storage, db } from '../../services/firebase/firebase';
import { NotificationService } from '../../services/notifications/NotificationService';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import * as Haptics from 'expo-haptics';

interface ExpenseDetailModalProps {
    isOpen: boolean;
    onClose: () => void;
    expense: any | null;
    currentUserId?: string;
    groupId?: string; // Necesario para la ruta de storage
    members?: { id: string; name: string }[];
    onEdit?: (expense: any) => void;
    onDelete?: (expense: any) => void;
    onUpdateExpense?: (updatedExpense: any) => void; // Para actualizar la UI localmente
}

export function ExpenseDetailModal({
    isOpen,
    onClose,
    expense,
    currentUserId,
    groupId,
    members = [],
    onEdit,
    onDelete,
    onUpdateExpense
}: ExpenseDetailModalProps) {
    const { isDark } = useTheme();
    const [isUploading, setIsUploading] = React.useState(false);
    const [isDownloading, setIsDownloading] = React.useState(false);
    const [viewingProof, setViewingProof] = React.useState<string | null>(null);

    // Formatear la fecha real del gasto
    const formattedDate = React.useMemo(() => {
        if (!expense?.date) return 'Sin fecha';
        try {
            const d = new Date(expense.date);
            return d.toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' });
        } catch {
            return expense.date;
        }
    }, [expense?.date]);

    if (!expense) return null;

    // El creador es quien pagó el gasto (comparado con el UID real del usuario actual)
    const isCreator = !!currentUserId && expense.paidById === currentUserId;

    // Verificaciones
    const verifications = expense.verifications || {};

    const handlePickImage = async () => {
        try {
            const result = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ['images'],
                allowsEditing: true,
                quality: 0.7,
            });

            if (!result.canceled && result.assets[0].uri && groupId && currentUserId) {
                await handleUploadProof(result.assets[0].uri);
            }
        } catch (error) {
            console.error('Error picking image:', error);
            Alert.alert('Error', 'No se pudo seleccionar la imagen');
        }
    };

    const handleUploadProof = async (uri: string) => {
        if (!groupId || !currentUserId || !expense.id) return;

        setIsUploading(true);
        try {
            const blob: Blob = await new Promise((resolve, reject) => {
                const xhr = new XMLHttpRequest();
                xhr.onload = function () {
                    resolve(xhr.response);
                };
                xhr.onerror = function (e) {
                    console.error("XHR error:", e);
                    reject(new TypeError("Network request failed"));
                };
                xhr.responseType = "blob";
                xhr.open("GET", uri, true);
                xhr.send(null);
            });

            // Ruta: groups/{groupId}/proofs/{expenseId}_{uid}
            const storageRef = ref(storage, `groups/${groupId}/proofs/${expense.id}_${currentUserId}`);
            await uploadBytes(storageRef, blob);
            const downloadUrl = await getDownloadURL(storageRef);

            const expenseRef = doc(db, 'shared_transactions', expense.id);
            const newVerifications = {
                ...verifications,
                [currentUserId]: {
                    status: 'verifying',
                    proofUrl: downloadUrl,
                    updatedAt: new Date().toISOString()
                }
            };

            await updateDoc(expenseRef, { verifications: newVerifications });
            onUpdateExpense?.({ ...expense, verifications: newVerifications });

            // Notificar al creador del gasto
            if (expense.paidById && expense.paidById !== currentUserId) {
                const member = members.find(m => m.id === currentUserId);
                const senderName = member?.name || 'Un colaborador';
                
                await NotificationService.sendPushNotification(
                    expense.paidById,
                    'Nuevo comprobante 📄',
                    `${senderName} ha subido un comprobante para "${expense.name}". Por favor, revísalo.`,
                    { expenseId: expense.id, groupId }
                );
            }

            Alert.alert('Éxito', 'Comprobante enviado. Le avisaremos a la otra parte para que lo revise.');
        } catch (error) {
            console.error('Error uploading proof:', error);
            Alert.alert('Error', 'Hubo un fallo al subir el comprobante');
        } finally {
            setIsUploading(false);
        }
    };

    const handleVerifyPayment = async (uid: string, action: 'paid' | 'pending') => {
        if (!expense.id) return;

        try {
            const expenseRef = doc(db, 'shared_transactions', expense.id);
            const newVerifications = {
                ...verifications,
                [uid]: {
                    ...verifications[uid],
                    status: action,
                    updatedAt: new Date().toISOString()
                }
            };

            await updateDoc(expenseRef, { verifications: newVerifications });
            onUpdateExpense?.({ ...expense, verifications: newVerifications });

            // Notificar al colaborador sobre el cambio de estado
            const statusLabel = action === 'paid' ? 'aceptado' : 'marcado como pendiente';
            const statusEmoji = action === 'paid' ? '✅' : '⏳';
            
            await NotificationService.sendPushNotification(
                uid,
                `Pago ${statusLabel} ${statusEmoji}`,
                `El creador de "${expense.name}" ha ${statusLabel} tu pago.`,
                { expenseId: expense.id, groupId }
            );

            if (action === 'paid') {
                Alert.alert('Verificado', 'Has marcado este pago como completado.');
            }
        } catch (error) {
            console.error('Error verifying payment:', error);
            Alert.alert('Error', 'No se pudo actualizar el estado del pago');
        }
    };

    const handleDownloadProof = async (url: string) => {
        if (isDownloading) return;
        
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        setIsDownloading(true);
        
        try {
            // Construir nombre de archivo descriptivo
            const baseName = (expense.name || 'comprobante').replace(/[^a-z0-9]/gi, '_').toLowerCase();
            const installmentSuffix = expense.installmentIndex !== undefined 
                ? `_pago_${expense.installmentIndex + 1}_${expense.totalMonths}` 
                : '';
            const filename = `${baseName}${installmentSuffix}`;
            const fileUri = `${FileSystem.cacheDirectory}${filename}.jpg`;
            
            const downloadResumable = FileSystem.createDownloadResumable(
                url,
                fileUri,
                {},
                () => {}
            );

            const result = await downloadResumable.downloadAsync();
            if (result && result.uri) {
                if (!(await Sharing.isAvailableAsync())) {
                    Alert.alert('Error', 'La función de compartir no está disponible en este dispositivo');
                    return;
                }
                await Sharing.shareAsync(result.uri);
            }
        } catch (error) {
            console.error('Error downloading proof:', error);
            Alert.alert('Error', 'No se pudo guardar la imagen');
        } finally {
            setIsDownloading(false);
        }
    };

    // Splits reales
    const splits: Record<string, number> = expense.splits || {};
    const hasSplits = Object.keys(splits).length > 0;

    const bg = isDark ? '#0A0A0A' : '#FFFFFF';
    const border = isDark ? '#27272A' : '#E4E4E7';
    const textMain = isDark ? '#F4F4F5' : '#18181B';
    const textMuted = isDark ? '#71717A' : '#A1A1AA';

    const getStatusConfig = (status?: string) => {
        switch (status) {
            case 'paid': return { color: '#10B981', label: 'Pagado', icon: CheckCircle2, bg: 'rgba(16,185,129,0.1)' };
            case 'verifying': return { color: '#F59E0B', label: 'Verificando', icon: Clock, bg: 'rgba(245,158,11,0.1)' };
            default: return { color: textMuted, label: 'Pendiente', icon: Clock, bg: 'rgba(113,113,122,0.1)' };
        }
    };

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title="Detalle del Gasto"
            description="Información desglosada del movimiento"
        >
            <ScrollView showsVerticalScrollIndicator={false} className="mt-4 pb-12">

                {/* Header Card */}
                <LiquidGlass
                    intensity={20}
                    className="p-6 rounded-[32px] mb-6 items-center"
                    style={{ backgroundColor: isDark ? 'rgba(10,10,10,0.6)' : 'rgba(244,244,245,0.8)', borderWidth: 1, borderColor: border }}
                >
                    <View style={{ backgroundColor: isDark ? '#18181B' : '#F4F4F5', borderColor: border, borderWidth: 1 }} className="w-16 h-16 rounded-full items-center justify-center mb-4">
                        <Receipt color={isDark ? '#A1A1AA' : '#71717A'} size={28} />
                    </View>
                    <Text style={{ color: textMain }} className="text-2xl font-black text-center tracking-tight mb-2 uppercase">
                        {expense.name}
                    </Text>
                    <Text style={{ color: textMuted }} className="text-xs font-bold uppercase tracking-[2px]">
                        {expense.duration || 'PAGO ÚNICO'}
                    </Text>
                </LiquidGlass>

                {/* Total */}
                <View className="mb-8 items-center">
                    <Text style={{ color: textMuted }} className="font-black text-[10px] uppercase tracking-[3px] mb-2">
                        Total Pagado
                    </Text>
                    <Text style={{ color: textMain }} className="text-5xl font-black tracking-tighter mb-1">
                        {formatCurrency(expense.totalPaid)}
                    </Text>
                    <View style={{ backgroundColor: isDark ? 'rgba(10,10,10,0.8)' : 'rgba(244,244,245,0.9)', borderColor: border, borderWidth: 1 }} className="flex-row items-center mt-3 px-4 py-2 rounded-2xl">
                        <Banknote color={textMuted} size={14} style={{ marginRight: 6 }} />
                        <Text style={{ color: textMuted }} className="font-bold text-xs">
                            Pagado por <Text style={{ color: textMain }}>{expense.paidBy || 'Desconocido'}</Text>
                        </Text>
                    </View>
                </View>

                {/* Info Grid */}
                <View className="flex-row gap-4 mb-6">
                    <View style={{ backgroundColor: bg, borderColor: border, borderWidth: 1, flex: 1 }} className="rounded-[28px] p-5">
                        <Calendar color={textMuted} size={18} style={{ marginBottom: 10 }} />
                        <Text style={{ color: textMuted }} className="font-black text-[9px] uppercase tracking-[2px] mb-1">Fecha</Text>
                        <Text style={{ color: textMain }} className="font-bold text-sm">{formattedDate}</Text>
                    </View>

                    <View style={{ backgroundColor: bg, borderColor: border, borderWidth: 1, flex: 1 }} className="rounded-[28px] p-5">
                        <Users color={textMuted} size={18} style={{ marginBottom: 10 }} />
                        <Text style={{ color: textMuted }} className="font-black text-[9px] uppercase tracking-[2px] mb-1">División</Text>
                        <Text style={{ color: textMain }} className="font-bold text-sm">{expense.splitMethod || 'Partes Iguales'}</Text>
                    </View>
                </View>


                {/* Desglose de splits */}
                {hasSplits && (
                    <View style={{ backgroundColor: bg, borderColor: border, borderWidth: 1 }} className="rounded-[32px] p-6 mb-8">
                        <View className="flex-row items-center mb-4">
                            <CreditCard color={textMuted} size={14} style={{ marginRight: 6 }} />
                            <Text style={{ color: textMuted }} className="font-black text-[9px] uppercase tracking-[2px]">Desglose por persona</Text>
                        </View>
                        {Object.entries(splits)
                            .sort(([uidA], [uidB]) => {
                                if (uidA === currentUserId) return -1;
                                if (uidB === currentUserId) return 1;
                                return 0;
                            })
                            .map(([uid, amt], i) => {
                                const isMe = uid === currentUserId;
                                const isPayer = uid === expense.paidById;
                                const verification = verifications[uid];
                                const status = isPayer ? 'paid' : (verification?.status || 'pending');
                                const statusCfg = getStatusConfig(status);
                                const member = members.find(m => m.id === uid);
                                const displayName = isMe ? 'Tú' : (member?.name || 'Miembro');
                                const initial = displayName.charAt(0).toUpperCase();

                                return (
                                    <View key={uid} style={{ borderTopWidth: i > 0 ? 1 : 0, borderTopColor: border, paddingVertical: 12 }}>
                                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                                                <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: isPayer ? (isDark ? 'rgba(99,102,241,0.2)' : 'rgba(99,102,241,0.1)') : (isDark ? '#18181B' : '#F4F4F5'), borderWidth: 1, borderColor: isPayer ? 'rgba(99,102,241,0.3)' : border, alignItems: 'center', justifyContent: 'center' }}>
                                                    <Text style={{ color: isPayer ? '#A5B4FC' : textMuted, fontSize: 13, fontWeight: '800' }}>{initial}</Text>
                                                </View>
                                                <View>
                                                    <View className="flex-row items-center gap-2">
                                                        <Text style={{ color: isMe ? textMain : textMuted, fontWeight: '700', fontSize: 14 }}>
                                                            {displayName}
                                                        </Text>
                                                        <View style={{ backgroundColor: statusCfg.bg, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                                                            <statusCfg.icon color={statusCfg.color} size={8} />
                                                            <Text style={{ color: statusCfg.color, fontSize: 8, fontWeight: '900', textTransform: 'uppercase' }}>{statusCfg.label}</Text>
                                                        </View>
                                                    </View>
                                                    {isPayer && (
                                                        <Text style={{ color: '#A5B4FC', fontSize: 9, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 1 }}>pagó todo</Text>
                                                    )}
                                                </View>
                                            </View>
                                            <Text style={{ color: isPayer ? '#A5B4FC' : textMain, fontWeight: '800', fontSize: 16 }}>
                                                {formatCurrency(Number(amt) || 0)}
                                            </Text>
                                        </View>

                                        {/* Acciones de Verificación */}
                                        {!isPayer && (
                                            <View className="flex-row mt-3 pl-11 gap-2">
                                                {/* Si soy yo y está pendiente, puedo subir */}
                                                {isMe && status === 'pending' && (
                                                    <Pressable
                                                        onPress={handlePickImage}
                                                        disabled={isUploading}
                                                        style={{ backgroundColor: isDark ? '#18181B' : '#F4F4F5', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderColor: border }}
                                                    >
                                                        {isUploading ? <ActivityIndicator size="small" color={textMain} /> : <Camera color={textMain} size={14} />}
                                                        <Text style={{ color: textMain, fontSize: 10, fontWeight: '800' }}>SUBIR COMPROBANTE</Text>
                                                    </Pressable>
                                                )}

                                                {/* Si hay comprobante, cualquiera puede verlo (o al menos el pagador y yo) */}
                                                {verification?.proofUrl && (
                                                    <Pressable
                                                        onPress={() => setViewingProof(verification.proofUrl)}
                                                        style={{ backgroundColor: 'rgba(99,102,241,0.1)', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderColor: 'rgba(99,102,241,0.2)' }}
                                                    >
                                                        <Eye color="#A5B4FC" size={14} />
                                                        <Text style={{ color: '#A5B4FC', fontSize: 10, fontWeight: '800' }}>VER COMPROBANTE</Text>
                                                    </Pressable>
                                                )}

                                                {/* Si soy el creador y está verificando, puedo validar */}
                                                {isCreator && status === 'verifying' && (
                                                    <Pressable
                                                        onPress={() => handleVerifyPayment(uid, 'paid')}
                                                        style={{ backgroundColor: 'rgba(16,185,129,0.1)', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderColor: 'rgba(16,185,129,0.2)' }}
                                                    >
                                                        <CheckCircle2 color="#10B981" size={14} />
                                                        <Text style={{ color: '#10B981', fontSize: 10, fontWeight: '800' }}>VALIDAR PAGO</Text>
                                                    </Pressable>
                                                )}
                                            </View>
                                        )}
                                    </View>
                                );
                            })}
                    </View>
                )}

                {/* Acciones — solo visible para el creador */}
                {isCreator ? (
                    <View className="flex-row gap-4 mb-4">
                        {(!expense.isMSI && !expense.parentExpenseId) && (
                            <Pressable
                                onPress={() => { onClose(); onEdit?.(expense); }}
                                style={{ flex: 1, flexDirection: 'row', backgroundColor: isDark ? '#18181B' : '#F4F4F5', borderColor: border, borderWidth: 1, alignItems: 'center', justifyContent: 'center', padding: 18, borderRadius: 24 }}
                                android_ripple={{ color: 'rgba(255,255,255,0.05)' }}
                            >
                                <Edit3 color={textMain} size={17} style={{ marginRight: 8 }} />
                                <Text style={{ color: textMain }} className="font-black text-xs uppercase tracking-widest">Editar</Text>
                            </Pressable>
                        )}

                        <Pressable
                            onPress={() => onDelete?.(expense)}
                            style={{ flex: 1, flexDirection: 'row', backgroundColor: 'rgba(244,63,94,0.08)', borderColor: 'rgba(244,63,94,0.2)', borderWidth: 1, alignItems: 'center', justifyContent: 'center', padding: 18, borderRadius: 24 }}
                            android_ripple={{ color: 'rgba(244,63,94,0.1)' }}
                        >
                            <Trash2 color="#F43F5E" size={17} style={{ marginRight: 8 }} />
                            <Text className="text-rose-500 font-black text-xs uppercase tracking-widest">Eliminar</Text>
                        </Pressable>
                    </View>
                ) : (
                    <View style={{ backgroundColor: isDark ? 'rgba(39,39,42,0.5)' : 'rgba(244,244,245,0.8)', borderColor: border, borderWidth: 1 }} className="p-5 rounded-[24px] items-center justify-center mb-4">
                        <Text style={{ color: textMuted }} className="text-[10px] font-bold uppercase tracking-widest text-center">
                            Solo <Text style={{ color: textMain }}>{expense.paidBy || 'el creador'}</Text> puede modificar este movimiento
                        </Text>
                    </View>
                )}

                <View className="h-8" />
            </ScrollView>

            {/* Visualizador de Comprobante */}
            {viewingProof && (
                <Modal
                    isOpen={!!viewingProof}
                    onClose={() => setViewingProof(null)}
                    title="Comprobante de Pago"
                    description="Imagen subida por el deudor"
                >
                    <View className="items-center justify-center p-4">
                        <View className="w-full relative">
                            <Image
                                source={{ uri: viewingProof }}
                                style={{ width: '100%', height: 400, borderRadius: 24 }}
                                resizeMode="contain"
                            />
                            
                            {/* Icono de Guardar en la esquina superior derecha */}
                            <Pressable
                                onPress={() => handleDownloadProof(viewingProof)}
                                disabled={isDownloading}
                                className="absolute top-4 right-4 w-12 h-12 rounded-full items-center justify-center shadow-lg"
                                style={{ 
                                    backgroundColor: isDark ? 'rgba(255,255,255,0.95)' : 'rgba(0,0,0,0.85)',
                                    zIndex: 10,
                                    opacity: isDownloading ? 0.7 : 1
                                }}
                            >
                                {isDownloading ? (
                                    <ActivityIndicator size="small" color={isDark ? '#000000' : '#FFFFFF'} />
                                ) : (
                                    <Download color={isDark ? '#000000' : '#FFFFFF'} size={22} />
                                )}
                            </Pressable>
                        </View>
                        
                        <View className="w-full mt-8">
                            <Pressable
                                className="w-full py-5 rounded-3xl items-center"
                                style={{ 
                                    backgroundColor: isDark ? '#FFFFFF' : '#000000',
                                    shadowColor: '#000000',
                                    shadowOffset: { width: 0, height: 4 },
                                    shadowOpacity: 0.2,
                                    shadowRadius: 8,
                                    elevation: 5
                                }}
                                onPress={() => setViewingProof(null)}
                            >
                                <Text 
                                    style={{ color: isDark ? '#000000' : '#FFFFFF' }}
                                    className="font-black uppercase tracking-[2px] text-xs"
                                >
                                    Cerrar
                                </Text>
                            </Pressable>
                        </View>
                    </View>
                </Modal>
            )}
        </Modal>
    );
}

const filterColor = '#6366F1';
