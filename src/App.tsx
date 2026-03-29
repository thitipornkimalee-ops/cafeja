import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Trash2, 
  Edit, 
  X, 
  Upload, 
  ShoppingCart, 
  LayoutDashboard, 
  LogOut, 
  Search,
  ChevronRight,
  Coffee,
  Cake,
  IceCream,
  Menu,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Settings,
  PackagePlus,
  History
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { auth, db, googleProvider } from './firebase';
import { Toaster, toast } from 'sonner';
import { format } from 'date-fns';
import { 
  signInWithPopup, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut, 
  onAuthStateChanged,
  User
} from 'firebase/auth';
import { 
  collection, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  doc, 
  onSnapshot, 
  query, 
  orderBy 
} from 'firebase/firestore';
import { cn } from './lib/utils';
import { Product, CartItem } from './types';

// --- Components ---

const Auth = ({ onAuthSuccess }: { onAuthSuccess: (user: User) => void }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (isLogin) {
        await signInWithEmailAndPassword(auth, email, password);
      } else {
        await createUserWithEmailAndPassword(auth, email, password);
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError('');
    setLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-amber-50 p-4">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white p-8 rounded-3xl shadow-2xl w-full max-w-md border border-gray-100"
      >
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-amber-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Coffee className="text-amber-600 w-8 h-8" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900">Cafe 55 POS</h1>
          <p className="text-gray-500 mt-2">ยินดีต้อนรับสู่ระบบจัดการร้านกาแฟ</p>
        </div>

        <form onSubmit={handleEmailAuth} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">อีเมล</label>
            <input 
              type="email" 
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-amber-500 focus:border-transparent outline-none transition-all"
              placeholder="example@mail.com"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">รหัสผ่าน</label>
            <input 
              type="password" 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-amber-500 focus:border-transparent outline-none transition-all"
              placeholder="••••••••"
              required
            />
          </div>

          {error && (
            <div className="p-3 bg-red-50 text-red-600 rounded-xl text-sm flex items-center gap-2">
              <AlertCircle size={16} />
              {error}
            </div>
          )}

          <button 
            type="submit" 
            disabled={loading}
            className="w-full bg-amber-600 text-white py-3 rounded-xl font-semibold hover:bg-amber-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {loading && <Loader2 className="animate-spin" size={20} />}
            {isLogin ? 'เข้าสู่ระบบ' : 'ลงทะเบียน'}
          </button>
        </form>

        <div className="relative my-8">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-gray-200"></div>
          </div>
          <div className="relative flex justify-center text-sm">
            <span className="px-2 bg-white text-gray-500 uppercase tracking-wider">หรือ</span>
          </div>
        </div>

        <button 
          onClick={handleGoogleSignIn}
          disabled={loading}
          className="w-full bg-white border border-gray-200 text-gray-700 py-3 rounded-xl font-semibold hover:bg-amber-50 transition-colors flex items-center justify-center gap-3"
        >
          <img src="https://www.google.com/favicon.ico" className="w-5 h-5" alt="Google" />
          เข้าสู่ระบบด้วย Google
        </button>

        <p className="text-center mt-6 text-gray-600 text-sm">
          {isLogin ? 'ยังไม่มีบัญชี?' : 'มีบัญชีอยู่แล้ว?'} {' '}
          <button 
            onClick={() => setIsLogin(!isLogin)}
            className="text-amber-600 font-semibold hover:underline"
          >
            {isLogin ? 'ลงทะเบียนที่นี่' : 'เข้าสู่ระบบที่นี่'}
          </button>
        </p>
      </motion.div>
    </div>
  );
};

const ProductModal = ({ 
  isOpen, 
  onClose, 
  product, 
  onSave 
}: { 
  isOpen: boolean; 
  onClose: () => void; 
  product?: Product | null;
  onSave: (data: Partial<Product>) => Promise<void>;
}) => {
  const [formData, setFormData] = useState<Partial<Product>>({
    title: '',
    price: 0,
    unit: 'แก้ว',
    detail: '',
    image: '',
    status: 'In Stock',
    category: 'กาแฟ',
    stock: 0
  });
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (product) {
      setFormData(product);
    } else {
      setFormData({
        title: '',
        price: 0,
        unit: 'แก้ว',
        detail: '',
        image: '',
        status: 'In Stock',
        category: 'กาแฟ',
        stock: 0
      });
    }
  }, [product, isOpen]);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    const data = new FormData();
    data.append('image', file);

    try {
      const res = await fetch('/api/upload', {
        method: 'POST',
        body: data
      });
      const result = await res.json();
      if (result.url) {
        setFormData(prev => ({ ...prev, image: result.url }));
      }
    } catch (err) {
      console.error('Upload failed', err);
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave(formData);
      onClose();
    } catch (err) {
      console.error('Save failed', err);
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <motion.div 
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="bg-white rounded-3xl w-full max-w-2xl overflow-hidden shadow-2xl"
      >
        <div className="p-6 border-b flex justify-between items-center bg-amber-50">
          <h2 className="text-xl font-bold text-gray-900">
            {product ? 'แก้ไขสินค้า' : 'เพิ่มสินค้าใหม่'}
          </h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-200 rounded-full transition-colors">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">ชื่อสินค้า</label>
              <input 
                type="text" 
                value={formData.title}
                onChange={e => setFormData({ ...formData, title: e.target.value })}
                className="w-full px-4 py-2 rounded-xl border border-gray-200 outline-none focus:ring-2 focus:ring-amber-500"
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">ราคา (บาท)</label>
                <input 
                  type="number" 
                  value={formData.price}
                  onChange={e => setFormData({ ...formData, price: Number(e.target.value) })}
                  className="w-full px-4 py-2 rounded-xl border border-gray-200 outline-none focus:ring-2 focus:ring-amber-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">หน่วย</label>
                <input 
                  type="text" 
                  value={formData.unit}
                  onChange={e => setFormData({ ...formData, unit: e.target.value })}
                  className="w-full px-4 py-2 rounded-xl border border-gray-200 outline-none focus:ring-2 focus:ring-amber-500"
                  required
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">จำนวนในคลัง (Stock)</label>
                <input 
                  type="number" 
                  value={formData.stock}
                  onChange={e => setFormData({ ...formData, stock: Number(e.target.value) })}
                  className="w-full px-4 py-2 rounded-xl border border-gray-200 outline-none focus:ring-2 focus:ring-amber-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">หมวดหมู่</label>
                <select 
                  value={formData.category}
                  onChange={e => setFormData({ ...formData, category: e.target.value })}
                  className="w-full px-4 py-2 rounded-xl border border-gray-200 outline-none focus:ring-2 focus:ring-amber-500"
                >
                  <option value="กาแฟ">กาแฟ</option>
                  <option value="ชา">ชา</option>
                  <option value="เบเกอรี่">เบเกอรี่</option>
                  <option value="ของหวาน">ของหวาน</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">สถานะ</label>
              <select 
                value={formData.status}
                onChange={e => setFormData({ ...formData, status: e.target.value as any })}
                className="w-full px-4 py-2 rounded-xl border border-gray-200 outline-none focus:ring-2 focus:ring-amber-500"
              >
                <option value="In Stock">In Stock</option>
                <option value="Sold Out">Sold Out</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">รายละเอียด</label>
              <textarea 
                value={formData.detail}
                onChange={e => setFormData({ ...formData, detail: e.target.value })}
                className="w-full px-4 py-2 rounded-xl border border-gray-200 outline-none focus:ring-2 focus:ring-amber-500 h-24 resize-none"
              />
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex flex-col items-center justify-center border-2 border-dashed border-gray-200 rounded-3xl p-6 bg-amber-50 relative overflow-hidden group min-h-[200px]">
                {formData.image ? (
                  <>
                    <img src={formData.image || undefined} alt="Preview" className="w-full h-full object-cover rounded-2xl" />
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-2">
                      <label className="cursor-pointer bg-white text-gray-900 px-4 py-2 rounded-xl font-semibold shadow-lg text-sm hover:bg-amber-50 transition-colors">
                        เปลี่ยนรูปภาพ
                        <input type="file" className="hidden" onChange={handleImageUpload} accept="image/*" />
                      </label>
                      <button 
                        type="button"
                        onClick={() => setFormData({ ...formData, image: '' })}
                        className="bg-red-600 text-white px-4 py-2 rounded-xl font-semibold shadow-lg text-sm hover:bg-red-700 transition-colors"
                      >
                        ลบรูปภาพ
                      </button>
                    </div>
                  </>
                ) : (
                  <label className="cursor-pointer flex flex-col items-center gap-2 text-gray-500">
                    <div className="w-12 h-12 bg-gray-200 rounded-full flex items-center justify-center">
                      {uploading ? <Loader2 className="animate-spin" /> : <Upload size={24} />}
                    </div>
                    <span className="text-sm font-medium">อัพโหลดรูปภาพสินค้า</span>
                    <input type="file" className="hidden" onChange={handleImageUpload} accept="image/*" />
                  </label>
                )}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">หรือใส่ URL รูปภาพ</label>
              <input 
                type="url" 
                value={formData.image}
                onChange={e => setFormData({ ...formData, image: e.target.value })}
                placeholder="https://example.com/image.jpg"
                className="w-full px-4 py-2 rounded-xl border border-gray-200 outline-none focus:ring-2 focus:ring-amber-500 text-sm"
              />
            </div>
          </div>

          <div className="md:col-span-2 flex justify-end gap-3 pt-4 border-t">
            <button 
              type="button" 
              onClick={onClose}
              className="px-6 py-2 rounded-xl font-semibold text-gray-600 hover:bg-amber-50 transition-colors"
            >
              ยกเลิก
            </button>
            <button 
              type="submit" 
              disabled={saving || uploading}
              className="px-8 py-2 rounded-xl font-semibold bg-amber-600 text-white hover:bg-amber-700 transition-colors disabled:opacity-50 flex items-center gap-2"
            >
              {saving && <Loader2 className="animate-spin" size={18} />}
              บันทึกข้อมูล
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
};

const RestockModal = ({ 
  isOpen, 
  onClose, 
  product, 
  onRestock 
}: { 
  isOpen: boolean; 
  onClose: () => void; 
  product: Product | null;
  onRestock: (amount: number) => Promise<void>;
}) => {
  const [amount, setAmount] = useState<number>(1);
  const [saving, setSaving] = useState(false);

  if (!isOpen || !product) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (amount <= 0) return;
    setSaving(true);
    try {
      await onRestock(amount);
      onClose();
      setAmount(1);
    } catch (err) {
      console.error('Restock failed', err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <motion.div 
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="bg-white rounded-3xl w-full max-w-md overflow-hidden shadow-2xl"
      >
        <div className="p-6 border-b flex justify-between items-center bg-amber-50">
          <h2 className="text-xl font-bold text-gray-900">รับสินค้าเข้าคลัง</h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-200 rounded-full transition-colors">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          <div className="flex items-center gap-4 p-4 bg-amber-50 rounded-2xl border border-amber-100">
            <img src={product.image || undefined} className="w-16 h-16 rounded-xl object-cover shadow-sm" alt="" />
            <div>
              <h3 className="font-bold text-gray-900">{product.title}</h3>
              <p className="text-sm text-gray-500">คงเหลือปัจจุบัน: {product.stock} {product.unit}</p>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">จำนวนที่รับเข้า ({product.unit})</label>
            <input 
              type="number" 
              min="1"
              value={amount}
              onChange={e => setAmount(Number(e.target.value))}
              className="w-full px-4 py-4 text-2xl font-bold text-center rounded-2xl border border-gray-200 outline-none focus:ring-2 focus:ring-amber-500"
              required
              autoFocus
            />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t">
            <button 
              type="button" 
              onClick={onClose}
              className="px-6 py-2 rounded-xl font-semibold text-gray-600 hover:bg-amber-50 transition-colors"
            >
              ยกเลิก
            </button>
            <button 
              type="submit" 
              disabled={saving}
              className="px-8 py-2 rounded-xl font-semibold bg-amber-600 text-white hover:bg-amber-700 transition-colors disabled:opacity-50 flex items-center gap-2"
            >
              {saving && <Loader2 className="animate-spin" size={18} />}
              ยืนยันการรับเข้า
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
};

const StockHistoryModal = ({ 
  isOpen, 
  onClose 
}: { 
  isOpen: boolean; 
  onClose: () => void; 
}) => {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isOpen) return;
    const q = query(collection(db, 'stock_logs'), orderBy('timestamp', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const items = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setLogs(items);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'stock_logs');
    });
    return () => unsubscribe();
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <motion.div 
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="bg-white rounded-3xl w-full max-w-3xl overflow-hidden shadow-2xl flex flex-col max-h-[80vh]"
      >
        <div className="p-6 border-b flex justify-between items-center bg-amber-50">
          <div className="flex items-center gap-3">
            <History className="text-amber-600" size={24} />
            <h2 className="text-xl font-bold text-gray-900">ประวัติการรับสินค้าเข้าคลัง</h2>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-200 rounded-full transition-colors">
            <X size={20} />
          </button>
        </div>

        <div className="flex-grow overflow-y-auto p-6 custom-scrollbar">
          {loading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="animate-spin text-amber-600" size={32} />
            </div>
          ) : logs.length === 0 ? (
            <div className="text-center py-12 text-gray-400">
              <History size={48} className="mx-auto mb-4 opacity-20" />
              <p>ยังไม่มีประวัติการรับสินค้า</p>
            </div>
          ) : (
            <table className="w-full text-left">
              <thead className="text-xs font-bold text-gray-400 uppercase tracking-wider border-b">
                <tr>
                  <th className="pb-3">วัน-เวลา</th>
                  <th className="pb-3">สินค้า</th>
                  <th className="pb-3 text-right">จำนวน</th>
                  <th className="pb-3 text-right">ผู้ดำเนินการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {logs.map((log) => (
                  <tr key={log.id} className="text-sm">
                    <td className="py-4 text-gray-500">
                      {format(new Date(log.timestamp), 'dd/MM/yyyy HH:mm')}
                    </td>
                    <td className="py-4 font-bold text-gray-900">
                      {log.productTitle}
                    </td>
                    <td className="py-4 text-right font-bold text-green-600">
                      +{log.amount}
                    </td>
                    <td className="py-4 text-right text-gray-500">
                      {log.addedBy}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </motion.div>
    </div>
  );
};

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData.map(provider => ({
        providerId: provider.providerId,
        displayName: provider.displayName,
        email: provider.email,
        photoUrl: provider.photoURL
      })) || []
    },
    operationType,
    path
  }
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

const DeleteConfirmModal = ({ 
  isOpen, 
  onClose, 
  product, 
  onConfirm 
}: { 
  isOpen: boolean; 
  onClose: () => void; 
  product: Product | null;
  onConfirm: () => Promise<void>;
}) => {
  const [deleting, setDeleting] = useState(false);

  if (!isOpen || !product) return null;

  const handleConfirm = async () => {
    setDeleting(true);
    try {
      await onConfirm();
      onClose();
    } catch (err) {
      console.error('Delete failed', err);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <motion.div 
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="bg-white rounded-3xl w-full max-w-md overflow-hidden shadow-2xl"
      >
        <div className="p-8 text-center">
          <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <Trash2 className="text-red-600" size={40} />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">ยืนยันการลบสินค้า</h2>
          <p className="text-gray-500 mb-8">
            คุณแน่ใจหรือไม่ว่าต้องการลบ <span className="font-bold text-gray-900">"{product.title}"</span>? 
            การดำเนินการนี้ไม่สามารถย้อนกลับได้
          </p>
          
          <div className="flex gap-3">
            <button 
              onClick={onClose}
              className="flex-1 py-3 rounded-2xl font-bold text-gray-600 bg-amber-50 hover:bg-amber-100 transition-all"
            >
              ยกเลิก
            </button>
            <button 
              onClick={handleConfirm}
              disabled={deleting}
              className="flex-1 py-3 rounded-2xl font-bold text-white bg-red-600 hover:bg-red-700 transition-all shadow-lg shadow-red-200 disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {deleting && <Loader2 className="animate-spin" size={18} />}
              ยืนยันการลบ
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [products, setProducts] = useState<Product[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [activeTab, setActiveTab] = useState('ทั้งหมด');
  const [view, setView] = useState<'pos' | 'manage'>('pos');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isRestockModalOpen, setIsRestockModalOpen] = useState(false);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [restockingProduct, setRestockingProduct] = useState<Product | null>(null);
  const [deletingProduct, setDeletingProduct] = useState<Product | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, 'cafe'), orderBy('title'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const items = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Product));
      setProducts(items);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'cafe');
    });
    return () => unsubscribe();
  }, [user]);

  const addToCart = (product: Product) => {
    if (product.status === 'Sold Out' || product.stock <= 0) {
      toast.error('สินค้านี้หมดชั่วคราว');
      return;
    }
    setCart(prev => {
      const existing = prev.find(item => item.id === product.id);
      if (existing) {
        if (existing.quantity >= product.stock) {
          toast.error('จำนวนสินค้าในคลังไม่เพียงพอ');
          return prev;
        }
        return prev.map(item => 
          item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prev, { ...product, quantity: 1 }];
    });
  };

  const removeFromCart = (id: string) => {
    setCart(prev => prev.filter(item => item.id !== id));
  };

  const updateQuantity = (id: string, delta: number) => {
    setCart(prev => prev.map(item => {
      if (item.id === id) {
        const newQty = Math.max(1, item.quantity + delta);
        if (newQty > item.stock) {
          toast.error('จำนวนสินค้าในคลังไม่เพียงพอ');
          return item;
        }
        return { ...item, quantity: newQty };
      }
      return item;
    }));
  };

  const handleCheckout = async () => {
    if (cart.length === 0) return;
    try {
      const promises = cart.map(item => {
        const newStock = item.stock - item.quantity;
        const path = `cafe/${item.id}`;
        return updateDoc(doc(db, 'cafe', item.id), {
          stock: newStock,
          status: newStock <= 0 ? 'Sold Out' : item.status
        }).catch(error => handleFirestoreError(error, OperationType.UPDATE, path));
      });
      await Promise.all(promises);
      toast.success('ชำระเงินสำเร็จ! ตัดสต็อกเรียบร้อย');
      setCart([]);
    } catch (err: any) {
      toast.error('เกิดข้อผิดพลาดในการชำระเงิน: ' + err.message);
    }
  };

  const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);

  const handleSaveProduct = async (data: Partial<Product>) => {
    try {
      if (editingProduct) {
        const path = `cafe/${editingProduct.id}`;
        try {
          await updateDoc(doc(db, 'cafe', editingProduct.id), data);
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, path);
        }
        toast.success('อัปเดตข้อมูลสินค้าสำเร็จ');
      } else {
        const path = 'cafe';
        try {
          await addDoc(collection(db, 'cafe'), data);
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, path);
        }
        toast.success('เพิ่มสินค้าใหม่สำเร็จ');
      }
    } catch (err: any) {
      console.error('Save failed', err);
      toast.error('ไม่สามารถบันทึกข้อมูลได้: ' + err.message);
    }
  };

  const handleRestock = async (amount: number) => {
    if (!restockingProduct) return;
    try {
      const newStock = restockingProduct.stock + amount;
      const productPath = `cafe/${restockingProduct.id}`;
      try {
        await updateDoc(doc(db, 'cafe', restockingProduct.id), {
          stock: newStock,
          status: newStock > 0 ? 'In Stock' : restockingProduct.status
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, productPath);
      }
      
      // Log the stock addition
      const logPath = 'stock_logs';
      try {
        await addDoc(collection(db, 'stock_logs'), {
          productId: restockingProduct.id,
          productTitle: restockingProduct.title,
          amount: amount,
          timestamp: new Date().toISOString(),
          addedBy: user?.email || 'unknown'
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, logPath);
      }

      toast.success(`รับสินค้า ${restockingProduct.title} เข้าคลังจำนวน ${amount} ${restockingProduct.unit} สำเร็จ`);
    } catch (err: any) {
      console.error('Restock failed', err);
      toast.error('ไม่สามารถรับสินค้าเข้าคลังได้: ' + err.message);
    }
  };

  const handleDeleteProduct = async () => {
    if (!deletingProduct) return;
    const path = `cafe/${deletingProduct.id}`;
    try {
      try {
        await deleteDoc(doc(db, 'cafe', deletingProduct.id));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, path);
      }
      toast.success('ลบสินค้าสำเร็จ');
    } catch (err: any) {
      toast.error('ไม่สามารถลบสินค้าได้: ' + err.message);
    }
  };

  const isAdmin = user?.email === '1parn2j3nan@gmail.com' || user?.email === 't@gmail.com';

  const filteredProducts = products.filter(p => 
    (activeTab === 'ทั้งหมด' || p.category === activeTab) && 
    p.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <Loader2 className="animate-spin text-amber-600" size={48} />
      </div>
    );
  }

  if (!user) {
    return <Auth onAuthSuccess={setUser} />;
  }

  return (
    <div className="flex h-screen bg-amber-50 overflow-hidden font-sans">
      {/* Sidebar */}
      <div className="w-20 md:w-24 bg-white border-r border-gray-200 flex flex-col items-center py-8 gap-8 shadow-sm z-20">
        <div className="w-12 h-12 bg-amber-600 rounded-2xl flex items-center justify-center shadow-lg shadow-amber-200">
          <Coffee className="text-white w-6 h-6" />
        </div>
        
        <nav className="flex flex-col gap-4 flex-grow">
          <button 
            onClick={() => setView('pos')}
            className={cn(
              "p-4 rounded-2xl transition-all group relative",
              view === 'pos' ? "bg-amber-50 text-amber-600" : "text-gray-400 hover:bg-amber-50 hover:text-gray-600"
            )}
          >
            <ShoppingCart size={24} />
            <span className="absolute left-full ml-4 px-2 py-1 bg-gray-800 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-50">ขายหน้าร้าน</span>
          </button>
          
          {isAdmin && (
            <button 
              onClick={() => setView('manage')}
              className={cn(
                "p-4 rounded-2xl transition-all group relative",
                view === 'manage' ? "bg-amber-50 text-amber-600" : "text-gray-400 hover:bg-amber-50 hover:text-gray-600"
              )}
            >
              <LayoutDashboard size={24} />
              <span className="absolute left-full ml-4 px-2 py-1 bg-gray-800 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-50">จัดการสินค้า</span>
            </button>
          )}
        </nav>

        <div className="flex flex-col gap-4">
          {isAdmin && (
            <button 
              onClick={() => {
                setEditingProduct(null);
                setIsModalOpen(true);
              }}
              className="p-4 text-green-600 hover:bg-green-50 rounded-2xl transition-all group relative"
            >
              <Plus size={24} />
              <span className="absolute left-full ml-4 px-2 py-1 bg-gray-800 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-50">เพิ่มสินค้าด่วน</span>
            </button>
          )}
          
          <button 
            onClick={() => signOut(auth)}
            className="p-4 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-2xl transition-all"
          >
            <LogOut size={24} />
          </button>
        </div>
      </div>

      {/* Main Content */}
      <main className="flex-grow flex flex-col overflow-hidden">
        {view === 'pos' ? (
          <div className="flex h-full">
            {/* Product Selection */}
            <div className="flex-grow flex flex-col p-6 overflow-hidden">
              <header className="flex justify-between items-center mb-8">
                <div>
                  <h1 className="text-3xl font-bold text-gray-900">โซนเลือกสินค้า</h1>
                  <p className="text-gray-500">เลือกรายการสินค้าเพื่อเพิ่มลงในตะกร้า</p>
                </div>
                <div className="relative w-72">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                  <input 
                    type="text" 
                    placeholder="ค้นหาสินค้า..."
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    className="w-full pl-12 pr-4 py-3 bg-white border border-gray-200 rounded-2xl outline-none focus:ring-2 focus:ring-amber-500 transition-all shadow-sm"
                  />
                </div>
              </header>

              <div className="flex gap-4 mb-8">
                {['ทั้งหมด', 'กาแฟ', 'ชา', 'เบเกอรี่', 'ของหวาน'].map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setActiveTab(cat)}
                    className={cn(
                      "px-8 py-3 rounded-2xl font-semibold transition-all flex items-center gap-2",
                      activeTab === cat 
                        ? "bg-amber-600 text-white shadow-lg shadow-amber-200 scale-105" 
                        : "bg-white text-gray-600 border border-gray-200 hover:border-amber-300"
                    )}
                  >
                    {cat === 'ทั้งหมด' && <Menu size={18} />}
                    {cat === 'กาแฟ' && <Coffee size={18} />}
                    {cat === 'ชา' && <Coffee size={18} />}
                    {cat === 'เบเกอรี่' && <Cake size={18} />}
                    {cat === 'ของหวาน' && <IceCream size={18} />}
                    {cat}
                  </button>
                ))}
              </div>

              <div className="flex-grow overflow-y-auto pr-2 custom-scrollbar">
                <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 pb-6">
                  <AnimatePresence mode="popLayout">
                    {filteredProducts.map((product) => (
                      <motion.div
                        layout
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.9 }}
                        key={product.id}
                        onClick={() => addToCart(product)}
                        className={cn(
                          "bg-white rounded-3xl p-4 shadow-sm border border-gray-100 cursor-pointer group transition-all hover:shadow-xl hover:border-amber-200 relative overflow-hidden",
                          product.status === 'Sold Out' && "opacity-60 grayscale cursor-not-allowed"
                        )}
                      >
                        <div className="aspect-[4/3] rounded-2xl overflow-hidden mb-4 bg-amber-100">
                          <img 
                            src={product.image || 'https://placehold.co/400x300?text=No+Image'} 
                            alt={product.title}
                            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                          />
                        </div>
                        <h3 className="font-bold text-gray-900 text-lg mb-1">{product.title}</h3>
                        <div className="flex justify-between items-center mb-1">
                          <span className="text-amber-600 font-bold text-xl">{product.price.toLocaleString()} <span className="text-sm font-normal text-gray-400">บาท</span></span>
                          <span className="text-xs text-gray-400 bg-amber-50 px-2 py-1 rounded-lg">{product.unit}</span>
                        </div>
                        <div className="text-xs text-gray-400">
                          คงเหลือ: <span className={cn("font-bold", product.stock <= 5 ? "text-red-500" : "text-gray-600")}>{product.stock}</span> {product.unit}
                        </div>
                        {(product.status === 'Sold Out' || product.stock <= 0) && (
                          <div className="absolute inset-0 flex items-center justify-center bg-black/10 backdrop-blur-[1px]">
                            <span className="bg-red-600 text-white px-4 py-1 rounded-full text-sm font-bold rotate-[-15deg]">SOLD OUT</span>
                          </div>
                        )}
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
              </div>
            </div>

            {/* Cart / Checkout */}
            <div className="w-[35%] bg-white border-l border-gray-200 flex flex-col shadow-2xl z-10">
              <div className="p-6 border-b">
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-10 h-10 bg-amber-100 rounded-xl flex items-center justify-center">
                    <ShoppingCart className="text-amber-600" size={20} />
                  </div>
                  <h2 className="text-2xl font-bold text-gray-900">รายการสั่งซื้อ</h2>
                </div>
                <p className="text-gray-500 text-sm">โต๊ะ: Take Away</p>
              </div>

              <div className="flex-grow overflow-y-auto p-6 space-y-4 custom-scrollbar">
                {cart.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-gray-400 gap-4">
                    <div className="w-20 h-20 bg-amber-50 rounded-full flex items-center justify-center">
                      <ShoppingCart size={32} />
                    </div>
                    <p>ยังไม่มีรายการในตะกร้า</p>
                  </div>
                ) : (
                  cart.map((item) => (
                    <motion.div 
                      initial={{ x: 20, opacity: 0 }}
                      animate={{ x: 0, opacity: 1 }}
                      key={item.id} 
                      className="flex gap-4 group"
                    >
                      <img src={item.image || undefined} className="w-16 h-16 rounded-xl object-cover shadow-sm" alt="" />
                      <div className="flex-grow">
                        <h4 className="font-bold text-gray-900 leading-tight">{item.title}</h4>
                        <p className="text-amber-600 font-semibold text-sm">{item.price.toLocaleString()} ฿</p>
                        <div className="flex items-center gap-3 mt-2">
                          <button 
                            onClick={() => updateQuantity(item.id, -1)}
                            className="w-7 h-7 rounded-lg border border-gray-200 flex items-center justify-center hover:bg-amber-50 transition-colors"
                          >
                            -
                          </button>
                          <span className="font-bold text-sm w-4 text-center">{item.quantity}</span>
                          <button 
                            onClick={() => updateQuantity(item.id, 1)}
                            className="w-7 h-7 rounded-lg border border-gray-200 flex items-center justify-center hover:bg-amber-50 transition-colors"
                          >
                            +
                          </button>
                        </div>
                      </div>
                      <button 
                        onClick={() => removeFromCart(item.id)}
                        className="text-gray-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all"
                      >
                        <Trash2 size={18} />
                      </button>
                    </motion.div>
                  ))
                )}
              </div>

              <div className="p-6 bg-amber-50 border-t space-y-4">
                <div className="flex justify-between items-center text-gray-600">
                  <span>ยอดรวม</span>
                  <span className="font-semibold">{total.toLocaleString()} ฿</span>
                </div>
                <div className="flex justify-between items-center text-gray-600">
                  <span>ภาษี (7%)</span>
                  <span className="font-semibold">{(total * 0.07).toLocaleString()} ฿</span>
                </div>
                <div className="pt-4 border-t flex justify-between items-center">
                  <h3 className="text-xl font-bold text-gray-900">ยอดรวมสุทธิ</h3>
                  <h3 className="text-3xl font-black text-amber-600">{(total * 1.07).toLocaleString()} <span className="text-sm font-bold">฿</span></h3>
                </div>
                
                <div className="grid grid-cols-2 gap-3 mt-4">
                  <button className="py-3 rounded-2xl border border-amber-200 text-amber-600 font-bold hover:bg-amber-50 transition-colors">พักบิล</button>
                  <button onClick={() => setCart([])} className="py-3 rounded-2xl border border-red-200 text-red-600 font-bold hover:bg-red-50 transition-colors">ยกเลิก</button>
                </div>
                <button 
                  disabled={cart.length === 0}
                  onClick={handleCheckout}
                  className="w-full py-5 bg-amber-600 text-white rounded-3xl font-black text-xl shadow-xl shadow-amber-200 hover:bg-amber-700 transition-all active:scale-95 disabled:opacity-50 disabled:shadow-none"
                >
                  ชำระเงิน (Charge)
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="p-8 h-full flex flex-col overflow-hidden">
            <header className="flex justify-between items-center mb-8">
              <div>
                <h1 className="text-3xl font-bold text-gray-900">จัดการรายการสินค้า</h1>
                <p className="text-gray-500">เพิ่ม แก้ไข หรือลบรายการสินค้าในระบบ</p>
              </div>
              <div className="flex gap-3">
                <button 
                  onClick={() => setIsHistoryModalOpen(true)}
                  className="bg-white text-gray-600 border border-gray-200 px-6 py-3 rounded-2xl font-bold flex items-center gap-2 hover:bg-amber-50 transition-all"
                >
                  <History size={20} />
                  ประวัติคลังสินค้า
                </button>
                <button 
                  onClick={() => {
                    setEditingProduct(null);
                    setIsModalOpen(true);
                  }}
                  className="bg-amber-600 text-white px-8 py-3 rounded-2xl font-bold flex items-center gap-2 shadow-lg shadow-amber-200 hover:bg-amber-700 transition-all"
                >
                  <Plus size={20} />
                  เพิ่มสินค้าใหม่
                </button>
              </div>
            </header>

            <div className="bg-white rounded-3xl shadow-sm border border-gray-100 flex-grow overflow-hidden flex flex-col">
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead className="bg-amber-50 border-b border-gray-100">
                    <tr>
                      <th className="px-6 py-4 font-bold text-gray-600 text-sm uppercase tracking-wider">สินค้า</th>
                      <th className="px-6 py-4 font-bold text-gray-600 text-sm uppercase tracking-wider">หมวดหมู่</th>
                      <th className="px-6 py-4 font-bold text-gray-600 text-sm uppercase tracking-wider">ราคา</th>
                      <th className="px-6 py-4 font-bold text-gray-600 text-sm uppercase tracking-wider">สต็อก (คงเหลือ)</th>
                      <th className="px-6 py-4 font-bold text-gray-600 text-sm uppercase tracking-wider">สถานะ</th>
                      <th className="px-6 py-4 font-bold text-gray-600 text-sm uppercase tracking-wider text-right">จัดการ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {products.map((product) => (
                      <tr key={product.id} className="hover:bg-amber-50/50 transition-colors">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-4">
                            <img src={product.image || undefined} className="w-12 h-12 rounded-xl object-cover shadow-sm" alt="" />
                            <div>
                              <div className="font-bold text-gray-900">{product.title}</div>
                              <div className="text-xs text-gray-400 truncate max-w-[200px]">{product.detail}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className="px-3 py-1 bg-amber-100 text-gray-600 rounded-full text-xs font-bold">{product.category}</span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="font-bold text-amber-600">{product.price.toLocaleString()} ฿</div>
                          <div className="text-xs text-gray-400">ต่อ {product.unit}</div>
                        </td>
                        <td className="px-6 py-4">
                          <div className={cn("font-bold", product.stock <= 5 ? "text-red-500" : "text-gray-900")}>
                            {product.stock} <span className="text-xs font-normal text-gray-400">{product.unit}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className={cn(
                            "px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1 w-fit",
                            (product.status === 'In Stock' && product.stock > 0) ? "bg-green-100 text-green-600" : "bg-red-100 text-red-600"
                          )}>
                            {(product.status === 'In Stock' && product.stock > 0) ? <CheckCircle2 size={12} /> : <AlertCircle size={12} />}
                            {(product.status === 'In Stock' && product.stock > 0) ? 'In Stock' : 'Sold Out'}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex justify-end gap-2">
                            <button 
                              onClick={() => {
                                setRestockingProduct(product);
                                setIsRestockModalOpen(true);
                              }}
                              title="รับสินค้าเข้าคลัง"
                              className="p-2 text-green-500 hover:bg-green-50 rounded-xl transition-colors"
                            >
                              <PackagePlus size={18} />
                            </button>
                            <button 
                              onClick={() => {
                                setEditingProduct(product);
                                setIsModalOpen(true);
                              }}
                              className="p-2 text-blue-500 hover:bg-blue-50 rounded-xl transition-colors"
                            >
                              <Edit size={18} />
                            </button>
                            <button 
                              onClick={() => {
                                setDeletingProduct(product);
                                setIsDeleteModalOpen(true);
                              }}
                              className="p-2 text-red-500 hover:bg-red-50 rounded-xl transition-colors"
                            >
                              <Trash2 size={18} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </main>

      <ProductModal 
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        product={editingProduct}
        onSave={handleSaveProduct}
      />

      <RestockModal 
        isOpen={isRestockModalOpen}
        onClose={() => setIsRestockModalOpen(false)}
        product={restockingProduct}
        onRestock={handleRestock}
      />

      <StockHistoryModal 
        isOpen={isHistoryModalOpen}
        onClose={() => setIsHistoryModalOpen(false)}
      />

      <DeleteConfirmModal 
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        product={deletingProduct}
        onConfirm={handleDeleteProduct}
      />

      <Toaster position="top-right" richColors />

      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #e5e7eb;
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #d1d5db;
        }
      `}</style>
    </div>
  );
}
