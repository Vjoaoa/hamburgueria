import React, { useState, useEffect, useRef } from 'react';
import { PRODUCTS as INITIAL_PRODUCTS } from './data/products';

// CONFIGURAÇÃO DA HAMBURGUERIA
const PHONE_NUMBER = "5531999999999";
const STORAGE_KEY = "burger_house_products_v1";
const OWNER_PIN = "1234";

const DEFAULT_IMAGE =
  "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=500&auto=format&fit=crop&q=60";

const CATEGORIES = ["Todos", "Hambúrgueres", "Porções", "Bebidas", "Combos"];

export default function App() {
  const [products, setProducts] = useState<any[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch {}
    return INITIAL_PRODUCTS.map((p: any) => ({ ...p, soldOut: false }));
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(products));
    } catch {}
  }, [products]);

  const [featuredId, setFeaturedId] = useState<string | number | null>(null);
  const [selectedCategory, setSelectedCategory] = useState("Todos");
  const [cart, setCart] = useState<any[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<any>(null);
  const [optionQuantities, setOptionQuantities] = useState<Record<string, number>>({});
  const [observation, setObservation] = useState('');

  // Segurança e Painel do Dono
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isOwnerPanelOpen, setIsOwnerPanelOpen] = useState(false);
  const [ownerTab, setOwnerTab] = useState<'add' | 'items'>('add');
  const [inputPin, setInputPin] = useState('');
  const [pinError, setPinError] = useState('');
  const [savedNotice, setSavedNotice] = useState('');

  // Formulário do Painel
  const [newName, setNewName] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [newCategory, setNewCategory] = useState('Hambúrgueres');
  const [newImage, setNewImage] = useState('');
  const [isDraggingPhoto, setIsDraggingPhoto] = useState(false);
  const [customOptions, setCustomOptions] = useState([
    { id: 1, name: 'Bacon Extra', price: '4.00' },
    { id: 2, name: 'Carne Extra (180g)', price: '8.00' },
  ]);

  const descriptionRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleLoginOwner = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputPin === OWNER_PIN) {
      setPinError('');
      setInputPin('');
      setSavedNotice('');
      setOwnerTab('add');
      setIsAuthModalOpen(false);
      setIsOwnerPanelOpen(true);
    } else {
      setPinError('Senha incorreta! Acesso negado.');
    }
  };

  const resizeDescriptionArea = (el: HTMLTextAreaElement | null) => {
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.max(64, el.scrollHeight)}px`;
  };

  useEffect(() => {
    if (isOwnerPanelOpen && ownerTab === 'add' && descriptionRef.current) {
      resizeDescriptionArea(descriptionRef.current);
    }
  }, [isOwnerPanelOpen, ownerTab, newDescription]);

  const handleImageFile = (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      alert('Selecione um arquivo de imagem válido.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setNewImage(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDropPhoto = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingPhoto(false);
    const droppedFile = e.dataTransfer?.files?.[0];
    if (droppedFile) {
      handleImageFile(droppedFile);
    }
  };

  const handleAddCustomOption = () => {
    setCustomOptions((prev) => [
      ...prev,
      { id: Date.now() + Math.random(), name: '', price: '' },
    ]);
  };

  const handleUpdateCustomOption = (id: number, field: string, value: string) => {
    setCustomOptions((prev) =>
      prev.map((opt) => (opt.id === id ? { ...opt, [field]: value } : opt))
    );
  };

  const handleRemoveCustomOption = (id: number) => {
    setCustomOptions((prev) => prev.filter((opt) => opt.id !== id));
  };

  // Checkout States
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [cep, setCep] = useState('');
  const [street, setStreet] = useState('');
  const [number, setNumber] = useState('');
  const [complement, setComplement] = useState('');
  const [neighborhood, setNeighborhood] = useState('');
  const [cepStatus, setCepStatus] = useState('');
  const [isLoadingCep, setIsLoadingCep] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('PIX');

  const handleOpenProduct = (product: any) => {
    if (product.soldOut) return;
    setSelectedProduct(product);
    setOptionQuantities({});
    setObservation('');
  };

  const toggleSoldOut = (productId: string | number) => {
    setProducts((prev) =>
      prev.map((p: any) => (p.id === productId ? { ...p, soldOut: !p.soldOut } : p))
    );
  };

  const handleRemoveProduct = (productId: string | number) => {
    setProducts((prev) => prev.filter((p: any) => p.id !== productId));
    setCart((prev) => prev.filter((item: any) => item.product.id !== productId));
    if (featuredId === productId) {
      setFeaturedId(null);
    }
  };

  const handleResetProducts = () => {
    setProducts(INITIAL_PRODUCTS.map((p: any) => ({ ...p, soldOut: false })));
    setFeaturedId(null);
  };

  const handleAddProduct = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedPrice = parseFloat(String(newPrice).replace(',', '.'));
    if (!newName.trim() || isNaN(parsedPrice) || parsedPrice <= 0) {
      alert("Preencha o nome e um preço válido maior que zero.");
      return;
    }

    const formattedOptions = customOptions
      .filter((opt) => opt.name.trim() !== '')
      .map((opt, idx) => ({
        id: `opt-${Date.now()}-${idx}`,
        name: opt.name.trim(),
        price: parseFloat(String(opt.price).replace(',', '.')) || 0,
      }));

    const created = {
      id: String(Date.now()),
      name: newName.trim(),
      description: newDescription.trim() || "Preparado na hora com ingredientes selecionados.",
      price: parsedPrice,
      image: newImage.trim() || DEFAULT_IMAGE,
      category: newCategory,
      soldOut: false,
      options: formattedOptions,
    };

    setProducts((prev) => [created, ...prev]);
    setFeaturedId(created.id);
    setNewName('');
    setNewDescription('');
    setNewPrice('');
    setNewImage('');
    setCustomOptions([]);
    setSavedNotice(`"${created.name}" adicionado com sucesso!`);
    if (descriptionRef.current) {
      descriptionRef.current.style.height = '64px';
    }
  };

  const changeOptionQty = (optionId: string, delta: number) => {
    setOptionQuantities((prev) => {
      const currentQty = prev[optionId] || 0;
      const nextQty = Math.max(0, currentQty + delta);
      const updated = { ...prev };
      if (nextQty === 0) {
        delete updated[optionId];
      } else {
        updated[optionId] = nextQty;
      }
      return updated;
    });
  };

  const getOptionsTotal = (product: any, quantitiesMap: Record<string, number>) => {
    if (!product?.options?.length) return 0;
    return product.options.reduce((acc: number, opt: any) => {
      const qty = quantitiesMap[opt.id] || 0;
      return acc + opt.price * qty;
    }, 0);
  };

  const getSelectedOptionsList = (product: any, quantitiesMap: Record<string, number>) => {
    if (!product?.options?.length) return [];
    return product.options
      .map((opt: any) => ({
        ...opt,
        quantity: quantitiesMap[opt.id] || 0,
      }))
      .filter((item: any) => item.quantity > 0);
  };

  const addToCart = () => {
    const selectedList = getSelectedOptionsList(selectedProduct, optionQuantities);
    const optionsTotal = getOptionsTotal(selectedProduct, optionQuantities);
    const itemTotal = selectedProduct.price + optionsTotal;

    const newItem = {
      cartId: Date.now(),
      product: selectedProduct,
      options: selectedList,
      observation,
      totalPrice: itemTotal,
    };

    setCart([...cart, newItem]);
    setSelectedProduct(null);
  };

  const removeFromCart = (cartId: number) => {
    setCart(cart.filter((item: any) => item.cartId !== cartId));
  };

  const handleSearchCep = async (rawCep: string) => {
    const cleanCep = rawCep.replace(/\D/g, '').slice(0, 8);
    const formattedCep = cleanCep.length > 5 ? `${cleanCep.slice(0, 5)}-${cleanCep.slice(5)}` : cleanCep;
    setCep(formattedCep);
    setCepStatus('');

    if (cleanCep.length !== 8) return;

    setIsLoadingCep(true);
    try {
      const response = await fetch(`https://viacep.com.br/ws/${cleanCep}/json/`);
      const data = await response.json();
      if (data.erro) {
        setCepStatus('CEP não encontrado. Preencha manualmente.');
      } else {
        if (data.logradouro) setStreet(data.logradouro);
        if (data.bairro) setNeighborhood(data.bairro);
        setCepStatus('Endereço encontrado!');
      }
    } catch {
      setCepStatus('Não foi possível consultar o CEP. Preencha manualmente.');
    } finally {
      setIsLoadingCep(false);
    }
  };

  const totalCart = cart.reduce((acc: number, item: any) => acc + item.totalPrice, 0);

  const buildFormattedAddress = () => {
    const mainPart = [street, number ? `nº ${number}` : ''].filter(Boolean).join(', ');
    const compPart = complement ? ` (${complement})` : '';
    const areaPart = [neighborhood ? `Bairro ${neighborhood}` : '', cep ? `CEP ${cep}` : ''].filter(Boolean).join(' - ');
    return `${mainPart}${compPart}${areaPart ? ` | ${areaPart}` : ''}`;
  };

  const handleSendOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName || !street || !number || !neighborhood) {
      alert("Por favor, preencha nome, rua, número e bairro!");
      return;
    }

    const fullAddress = buildFormattedAddress();
    let message = `🍔 *NOVO PEDIDO - CARDÁPIO DIGITAL*\n\n`;
    message += `*Cliente:* ${customerName}\n`;
    message += `*Endereço:* ${fullAddress}\n`;
    message += `*Pagamento:* ${paymentMethod}\n\n`;
    message += `*ITENS DO PEDIDO:*\n`;

    cart.forEach((item: any, index: number) => {
      message += `\n${index + 1}. *${item.product.name}* - R$ ${item.totalPrice.toFixed(2)}`;
      if (item.options.length > 0) {
        const formattedOpts = item.options.map((o: any) => `${o.quantity}x ${o.name}`).join(', ');
        message += `\n   └ Adicionais: ${formattedOpts}`;
      }
      if (item.observation) {
        message += `\n   └ Obs: ${item.observation}`;
      }
    });

    message += `\n\n*TOTAL DO PEDIDO:* R$ ${totalCart.toFixed(2)}`;
    const encodedMessage = encodeURIComponent(message);
    window.open(`https://wa.me/${PHONE_NUMBER}?text=${encodedMessage}`, '_blank');
  };

  const currentOptionsTotal = selectedProduct ? getOptionsTotal(selectedProduct, optionQuantities) : 0;

  // Filtro por Categoria
  const filteredProducts = selectedCategory === "Todos"
    ? products
    : products.filter((p: any) => (p.category || "Hambúrgueres") === selectedCategory);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans pb-36 selection:bg-amber-500 selection:text-slate-950">
      
      {/* Header com Glassmorphism e Botão de Gestão */}
      <header className="bg-slate-900/90 backdrop-blur-md border-b border-slate-800/80 p-4 sticky top-0 z-30 shadow-xl">
        <div className="max-w-xl mx-auto flex justify-between items-center gap-2">
          <div>
            <h1 className="text-xl font-black tracking-tight text-amber-500 flex items-center gap-1.5">
              Burger House <span className="text-sm">🍔</span>
            </h1>
            <p className="text-[11px] text-slate-400 font-medium">Cardápio Digital & Pedidos</p>
          </div>
          
          <div className="flex items-center gap-2">
            <span className="bg-emerald-500/10 text-emerald-400 text-[11px] px-2.5 py-1 rounded-full font-bold border border-emerald-500/20 flex items-center gap-1.5 shadow-sm">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              Aberto
            </span>
            
            <button
              type="button"
              onClick={() => {
                setPinError('');
                setInputPin('');
                setIsAuthModalOpen(true);
              }}
              className="bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs px-3 py-1.5 rounded-xl font-bold border border-slate-700/80 transition-all active:scale-95 flex items-center gap-1.5 shadow-sm"
              title="Painel de Controle"
            >
              <span>⚙️</span>
              <span>Gestão</span>
            </button>
          </div>
        </div>
      </header>

      {/* Conteúdo Principal */}
      <main className="max-w-xl mx-auto p-4 space-y-6">
        
        {/* Vitrine Interativa de Destaque */}
        {products.length > 0 && (() => {
          const featured = products.find((p: any) => p.id === featuredId) || products[0];

          return (
            <section className="bg-gradient-to-b from-slate-800/90 to-slate-900/90 border border-slate-700/70 rounded-3xl p-5 overflow-hidden shadow-2xl glow-amber relative">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-5">
                <div className="flex-1 w-full space-y-3">
                  <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-amber-400 bg-amber-500/10 border border-amber-500/30 px-3 py-1 rounded-full shadow-inner">
                    ✨ Destaque Especial
                  </span>

                  <div key={featured.id} className="dish-text-enter space-y-1.5">
                    <h2 className="text-xl sm:text-2xl font-black text-slate-100 tracking-tight">
                      {featured.name}
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-300 leading-relaxed line-clamp-2">
                      {featured.description}
                    </p>
                    <p className="text-lg font-black text-amber-400">
                      {featured.soldOut
                        ? 'Esgotado no momento'
                        : `R$ ${Number(featured.price).toFixed(2)}`}
                    </p>
                  </div>

                  {/* Miniaturas clicáveis */}
                  <div className="pt-1">
                    <div className="flex items-center gap-2.5 overflow-x-auto pb-2 scrollbar-none">
                      {products.slice(0, 5).map((item: any) => {
                        const isActive = item.id === featured.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => setFeaturedId(item.id)}
                            className={`relative w-12 h-12 rounded-full overflow-hidden flex-shrink-0 border-2 transition-all active:scale-90 ${
                              isActive
                                ? 'border-amber-400 scale-105 shadow-lg shadow-amber-500/30'
                                : 'border-slate-700 opacity-50 hover:opacity-100'
                            }`}
                            title={item.name}
                          >
                            <img
                              src={item.image || DEFAULT_IMAGE}
                              alt={item.name}
                              className="w-full h-full object-cover"
                            />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Imagem Grande Animada */}
                <div className="relative w-40 h-40 sm:w-44 sm:h-44 flex-shrink-0 flex items-center justify-center">
                  <div className="absolute inset-0 bg-amber-500/10 rounded-full blur-xl animate-pulse" />
                  <img
                    key={featured.id}
                    src={featured.image || DEFAULT_IMAGE}
                    alt={featured.name}
                    onClick={() => handleOpenProduct(featured)}
                    className="w-full h-full object-cover rounded-full border-2 border-amber-400/50 shadow-2xl dish-showcase-enter cursor-pointer hover:scale-105 transition-transform active:scale-95 relative z-10"
                  />
                </div>
              </div>
            </section>
          );
        })()}

        {/* Filtro por Categorias (Pílulas Scrolláveis) */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
          {CATEGORIES.map((cat) => {
            const isActive = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all active:scale-95 border ${
                  isActive
                    ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-md shadow-amber-500/20'
                    : 'bg-slate-900/80 text-slate-400 border-slate-800 hover:text-slate-200 hover:border-slate-700'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Lista de Produtos */}
        <div className="space-y-3">
          <h2 className="text-sm font-bold text-slate-400 uppercase tracking-wider">
            {selectedCategory === "Todos" ? "Cardápio Completo" : selectedCategory}
          </h2>

          <div className="grid gap-3.5">
          {filteredProducts.map((product: any, idx: number) => {
            const isSoldOut = Boolean(product.soldOut);
            const isPopular = idx === 0; // Badge fixa apenas no 1º item da lista

            return (
              <div
                key={product.id}
                onClick={() => handleOpenProduct(product)}
                style={{ animationDelay: `${Math.min(idx * 50, 300)}ms` }}
                className={`group relative card-pop-in bg-slate-900/80 border rounded-2xl p-3.5 flex gap-4 transition-all duration-300 ${
                  isSoldOut
                    ? 'border-rose-500/20 opacity-55 cursor-not-allowed'
                    : 'border-slate-800/80 cursor-pointer hover:border-amber-500/50 hover:bg-slate-900 hover:-translate-y-1 active:scale-[0.98] hover:shadow-2xl hover:shadow-amber-500/5'
                }`}
              >
                <div className="relative w-24 h-24 flex-shrink-0 overflow-hidden rounded-xl bg-slate-800">
                  <img
                    src={product.image || DEFAULT_IMAGE}
                    alt={product.name}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                  />
                  {isPopular && !isSoldOut && (
                    <span className="absolute top-1 left-1 bg-amber-500 text-slate-950 text-[9px] font-black uppercase px-1.5 py-0.5 rounded-md shadow-md badge-pulse">
                      🔥 Mais Pedido
                    </span>
                  )}
                </div>

                <div className="flex-1 flex flex-col justify-between py-0.5">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-bold text-slate-100 group-hover:text-amber-400 transition-colors">
                        {product.name}
                      </h3>
                      {isSoldOut && (
                        <span className="bg-rose-500/15 text-rose-300 border border-rose-500/30 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full">
                          Esgotado
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-400 line-clamp-2 mt-1 leading-relaxed">
                      {product.description}
                    </p>
                  </div>

                  <div className="flex items-center justify-between mt-2">
                    <span className="text-amber-400 font-black text-sm">
                      {isSoldOut ? 'Indisponível' : `R$ ${product.price.toFixed(2)}`}
                    </span>
                    {!isSoldOut && (
                      <span className="text-xs font-bold text-slate-300 bg-slate-800 border border-slate-700/60 group-hover:border-amber-400 group-hover:bg-amber-500 group-hover:text-slate-950 px-3 py-1 rounded-lg transition-all shadow-sm">
                        + Pedir
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        </div>
      </main>

      {/* Modal Autenticação do Dono */}
      {isAuthModalOpen && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-4 modal-pop">
          <div className="bg-slate-900 w-full max-w-sm rounded-3xl p-6 border border-slate-800 shadow-2xl">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
                <span>⚙️</span> Painel de Gestão
              </h3>
              <button
                onClick={() => setIsAuthModalOpen(false)}
                className="text-slate-400 hover:text-slate-200 text-lg font-bold"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-slate-400 mb-4">
              Digite a senha PIN para acessar as configurações do cardápio.
            </p>

            <form onSubmit={handleLoginOwner} className="space-y-4">
              <div>
                <input
                  type="password"
                  required
                  value={inputPin}
                  onChange={(e) => setInputPin(e.target.value)}
                  placeholder="Senha (Ex: 1234)"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-center text-lg tracking-widest text-slate-100 focus:outline-none focus:border-amber-500"
                />
                {pinError && (
                  <p className="text-xs text-rose-400 mt-2 font-medium text-center">
                    {pinError}
                  </p>
                )}
              </div>

              <button
                type="submit"
                className="w-full bg-amber-500 hover:bg-amber-400 text-slate-950 font-black py-3 rounded-xl transition-all active:scale-95 shadow-lg shadow-amber-500/20"
              >
                Entrar no Painel
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Modal Painel do Dono */}
      {isOwnerPanelOpen && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 modal-pop">
          <div className="bg-slate-900 w-full max-w-lg rounded-t-3xl sm:rounded-3xl max-h-[90vh] overflow-y-auto p-6 border border-slate-800 shadow-2xl">
            <div className="flex justify-between items-center mb-4">
              <div>
                <h3 className="text-base font-bold text-slate-100">Painel do Dono</h3>
                <p className="text-xs text-slate-400">Gerenciamento de produtos e estoque</p>
              </div>
              <button
                onClick={() => setIsOwnerPanelOpen(false)}
                className="text-slate-400 hover:text-slate-200 text-lg font-bold"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 bg-slate-950 p-1.5 rounded-2xl border border-slate-800 mb-5">
              <button
                type="button"
                onClick={() => {
                  setOwnerTab('add');
                  setSavedNotice('');
                }}
                className={`py-2 px-3 rounded-xl text-xs font-bold transition-all ${
                  ownerTab === 'add'
                    ? 'bg-amber-500 text-slate-950 shadow-md'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                + Criar Novo Lanche
              </button>

              <button
                type="button"
                onClick={() => {
                  setOwnerTab('items');
                  setSavedNotice('');
                }}
                className={`py-2 px-3 rounded-xl text-xs font-bold transition-all ${
                  ownerTab === 'items'
                    ? 'bg-amber-500 text-slate-950 shadow-md'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Itens Salvos ({products.length})
              </button>
            </div>

            {savedNotice && ownerTab === 'add' && (
              <div className="mb-4 bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-medium px-3.5 py-2.5 rounded-xl flex items-center justify-between gap-2">
                <span>{savedNotice}</span>
                <button
                  type="button"
                  onClick={() => setOwnerTab('items')}
                  className="underline font-bold text-emerald-200"
                >
                  Ver itens
                </button>
              </div>
            )}

            {/* Form de Cadastro */}
            {ownerTab === 'add' && (
              <form onSubmit={handleAddProduct} className="space-y-3.5">
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                    Nome do Lanche
                  </label>
                  <input
                    type="text"
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="Ex: Monster Cheddar Burger"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-sm text-slate-200 focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                      Preço (R$)
                    </label>
                    <input
                      type="text"
                      inputMode="decimal"
                      required
                      value={newPrice}
                      onChange={(e) => setNewPrice(e.target.value)}
                      placeholder="Ex: 34.90"
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-sm text-slate-200 focus:outline-none focus:border-amber-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                      Categoria
                    </label>
                    <select
                      value={newCategory}
                      onChange={(e) => setNewCategory(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-sm text-slate-200 focus:outline-none focus:border-amber-500"
                    >
                      <option value="Hambúrgueres">Hambúrgueres</option>
                      <option value="Porções">Porções</option>
                      <option value="Bebidas">Bebidas</option>
                      <option value="Combos">Combos</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                    Descrição dos Ingredientes
                  </label>
                  <textarea
                    ref={descriptionRef}
                    value={newDescription}
                    onChange={(e) => {
                      setNewDescription(e.target.value);
                      resizeDescriptionArea(e.target);
                    }}
                    placeholder="Ex: Pão brioche artesanal, 2 blends de 160g..."
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-sm text-slate-200 focus:outline-none focus:border-amber-500 resize-none overflow-hidden min-h-[64px]"
                  />
                </div>

                {/* Adicionais Dinâmicos */}
                <div className="space-y-2 pt-2 border-t border-slate-800">
                  <div className="flex items-center justify-between">
                    <label className="block text-[11px] font-bold text-amber-400 uppercase tracking-wider">
                      Adicionais deste Item
                    </label>
                    <button
                      type="button"
                      onClick={handleAddCustomOption}
                      className="text-xs text-amber-400 hover:text-amber-300 font-bold underline"
                    >
                      + Criar Adicional
                    </button>
                  </div>

                  {customOptions.map((opt) => (
                    <div key={opt.id} className="flex items-center gap-2">
                      <input
                        type="text"
                        placeholder="Nome (ex: Bacon Extra)"
                        value={opt.name}
                        onChange={(e) => handleUpdateCustomOption(opt.id, 'name', e.target.value)}
                        className="flex-1 bg-slate-950 border border-slate-800 rounded-xl p-2 text-xs text-slate-200 focus:outline-none focus:border-amber-500"
                      />
                      <input
                        type="text"
                        inputMode="decimal"
                        placeholder="R$ (ex: 5.00)"
                        value={opt.price}
                        onChange={(e) => handleUpdateCustomOption(opt.id, 'price', e.target.value)}
                        className="w-24 bg-slate-950 border border-slate-800 rounded-xl p-2 text-xs text-slate-200 focus:outline-none focus:border-amber-500"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveCustomOption(opt.id)}
                        className="text-rose-400 hover:text-rose-300 text-xs p-1 font-bold"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>

                {/* Foto com Arrastar/Clicar */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                    Foto do Produto
                  </label>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleImageFile(e.target.files?.[0])}
                    className="hidden"
                  />

                  <div
                    onClick={() => fileInputRef.current?.click()}
                    onDragOver={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setIsDraggingPhoto(true);
                    }}
                    onDragLeave={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setIsDraggingPhoto(false);
                    }}
                    onDrop={handleDropPhoto}
                    className={`border-2 border-dashed rounded-2xl p-4 text-center cursor-pointer transition-all ${
                      isDraggingPhoto
                        ? 'border-amber-400 bg-amber-500/10'
                        : 'border-slate-800 bg-slate-950 hover:border-amber-500/50'
                    }`}
                  >
                    {newImage ? (
                      <div className="flex flex-col items-center gap-2">
                        <img
                          src={newImage}
                          alt="Prévia"
                          className="w-24 h-24 object-cover rounded-xl border border-slate-700"
                        />
                        <span className="text-xs text-emerald-400 font-bold">
                          Foto Selecionada! Clique para alterar.
                        </span>
                      </div>
                    ) : (
                      <div className="space-y-1">
                        <p className="text-xs font-bold text-slate-300">
                          Clique ou arraste a imagem aqui
                        </p>
                        <p className="text-[10px] text-slate-500">
                          PNG, JPG ou WEBP (opcional)
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full bg-amber-500 hover:bg-amber-400 text-slate-950 font-black py-3 rounded-xl transition-all active:scale-95 shadow-lg shadow-amber-500/20"
                >
                  Salvar no Cardápio
                </button>
              </form>
            )}

            {/* Lista dos Itens Cadastrados */}
            {ownerTab === 'items' && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    Produtos ({products.length})
                  </span>
                  <button
                    type="button"
                    onClick={handleResetProducts}
                    className="text-xs text-slate-400 hover:text-amber-400 underline"
                  >
                    Restaurar Padrão
                  </button>
                </div>

                {products.map((prod: any) => (
                  <div
                    key={prod.id}
                    className="bg-slate-950 p-3 rounded-xl border border-slate-800 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-xs text-slate-100 truncate">{prod.name}</p>
                      <p className="text-xs text-amber-400 font-semibold">
                        R$ {Number(prod.price).toFixed(2)}{' '}
                        {prod.soldOut && (
                          <span className="text-rose-400 ml-1 font-bold">• ESGOTADO</span>
                        )}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 flex-shrink-0">
                      <button
                        type="button"
                        onClick={() => toggleSoldOut(prod.id)}
                        className={`text-xs font-bold px-2.5 py-1.5 rounded-lg border transition-all active:scale-95 ${
                          prod.soldOut
                            ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                            : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                        }`}
                      >
                        {prod.soldOut ? 'Ativar' : 'Esgotar'}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleRemoveProduct(prod.id)}
                        className="text-xs font-bold px-2.5 py-1.5 rounded-lg bg-rose-500/15 text-rose-300 border border-rose-500/30 active:scale-95"
                      >
                        Remover
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal Detalhes do Produto */}
      {selectedProduct && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 modal-pop">
          <div className="bg-slate-900 w-full max-w-lg rounded-t-3xl sm:rounded-3xl max-h-[90vh] overflow-y-auto p-6 border border-slate-800 shadow-2xl">
            <div className="flex justify-between items-start mb-3">
              <h3 className="text-lg font-black text-slate-100 tracking-tight">
                {selectedProduct.name}
              </h3>
              <button
                onClick={() => setSelectedProduct(null)}
                className="text-slate-400 hover:text-slate-200 text-lg font-bold"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed mb-4">
              {selectedProduct.description}
            </p>

            {/* Opções de Adicionais com Botões + e - */}
            {selectedProduct.options && selectedProduct.options.length > 0 && (
              <div className="mb-4">
                <h4 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                  Escolha seus Adicionais
                </h4>
                <div className="space-y-2">
                  {selectedProduct.options.map((opt: any) => {
                    const qty = optionQuantities[opt.id] || 0;
                    return (
                      <div
                        key={opt.id}
                        className="flex items-center justify-between p-3 bg-slate-950 rounded-xl border border-slate-800"
                      >
                        <div>
                          <span className="text-xs font-bold text-slate-200 block">
                            {opt.name}
                          </span>
                          <span className="text-xs text-amber-400 font-semibold">
                            + R$ {opt.price.toFixed(2)} cada
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => changeOptionQty(opt.id, -1)}
                            disabled={qty === 0}
                            className="w-8 h-8 rounded-xl bg-slate-800 border border-slate-700 text-slate-200 font-bold flex items-center justify-center disabled:opacity-30 disabled:cursor-not-allowed active:scale-90"
                          >
                            -
                          </button>
                          <span className="w-5 text-center text-xs font-black text-amber-400">
                            {qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => changeOptionQty(opt.id, 1)}
                            className="w-8 h-8 rounded-xl bg-amber-500 text-slate-950 font-bold flex items-center justify-center active:scale-90 shadow-md shadow-amber-500/20"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="mb-5">
              <h4 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                Observações do Lanche
              </h4>
              <textarea
                value={observation}
                onChange={(e) => setObservation(e.target.value)}
                placeholder="Ex: Sem cebola, maionese à parte..."
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-slate-200 focus:outline-none focus:border-amber-500"
                rows={2}
              />
            </div>

            <button
              onClick={addToCart}
              className="w-full bg-amber-500 hover:bg-amber-400 text-slate-950 font-black py-3.5 rounded-2xl transition-all active:scale-95 shadow-xl shadow-amber-500/20 text-sm"
            >
              Adicionar • R$ {(selectedProduct.price + currentOptionsTotal).toFixed(2)}
            </button>
          </div>
        </div>
      )}

      {/* Barra Fixa Flutuante do Carrinho */}
      {cart.length > 0 && !isCheckoutOpen && (
        <div className="fixed bottom-4 inset-x-4 max-w-xl mx-auto z-40">
          <div className="bg-slate-900/95 backdrop-blur-md border border-slate-800 p-4 rounded-2xl shadow-2xl glow-amber flex items-center justify-between gap-4">
            <div>
              <p className="text-[11px] text-slate-400 font-semibold">
                {cart.length} {cart.length === 1 ? 'item' : 'itens'} no pedido
              </p>
              <p className="text-lg font-black text-amber-400">R$ {totalCart.toFixed(2)}</p>
            </div>
            <button
              onClick={() => setIsCheckoutOpen(true)}
              className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-black px-5 py-3 rounded-xl transition-all active:scale-95 text-xs shadow-lg shadow-amber-500/20"
            >
              Finalizar Pedido 🚀
            </button>
          </div>
        </div>
      )}

      {/* Modal Checkout */}
      {isCheckoutOpen && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 modal-pop">
          <div className="bg-slate-900 w-full max-w-lg rounded-t-3xl sm:rounded-3xl max-h-[90vh] overflow-y-auto p-6 border border-slate-800 shadow-2xl">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-base font-black text-slate-100">Resumo do Pedido</h3>
              <button
                onClick={() => setIsCheckoutOpen(false)}
                className="text-slate-400 hover:text-slate-200 text-lg font-bold"
              >
                ✕
              </button>
            </div>

            <div className="space-y-2.5 mb-5 max-h-48 overflow-y-auto pr-1">
              {cart.map((item: any) => (
                <div
                  key={item.cartId}
                  className="bg-slate-950 p-3 rounded-xl border border-slate-800 flex justify-between items-start"
                >
                  <div>
                    <h5 className="font-bold text-slate-200 text-xs">{item.product.name}</h5>
                    {item.options.length > 0 && (
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        + {item.options.map((o: any) => `${o.quantity}x ${o.name}`).join(', ')}
                      </p>
                    )}
                    {item.observation && (
                      <p className="text-[11px] text-amber-400/80 italic mt-0.5">
                        Obs: {item.observation}
                      </p>
                    )}
                    <span className="text-amber-400 font-black text-xs mt-1 block">
                      R$ {item.totalPrice.toFixed(2)}
                    </span>
                  </div>
                  <button
                    onClick={() => removeFromCart(item.cartId)}
                    className="text-rose-400 hover:text-rose-300 text-xs font-bold p-1"
                  >
                    Remover
                  </button>
                </div>
              ))}
            </div>

            <form onSubmit={handleSendOrder} className="space-y-3.5">
              <div>
                <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                  Seu Nome
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Ex: João Silva"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-slate-200 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                  CEP (Auto-preenchimento)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={cep}
                  onChange={(e) => handleSearchCep(e.target.value)}
                  placeholder="00000-000"
                  maxLength={9}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-slate-200 focus:outline-none focus:border-amber-500"
                />
                {isLoadingCep && (
                  <p className="text-[11px] text-amber-400 mt-1">Buscando CEP...</p>
                )}
                {!isLoadingCep && cepStatus && (
                  <p className="text-[11px] text-slate-400 mt-1">{cepStatus}</p>
                )}
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                  Rua / Logradouro
                </label>
                <input
                  type="text"
                  required
                  value={street}
                  onChange={(e) => setStreet(e.target.value)}
                  placeholder="Rua, Avenida..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-slate-200 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                    Número
                  </label>
                  <input
                    type="text"
                    required
                    value={number}
                    onChange={(e) => setNumber(e.target.value)}
                    placeholder="Ex: 120"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-slate-200 focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                    Complemento
                  </label>
                  <input
                    type="text"
                    value={complement}
                    onChange={(e) => setComplement(e.target.value)}
                    placeholder="Apto, Bloco..."
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-slate-200 focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                  Bairro
                </label>
                <input
                  type="text"
                  required
                  value={neighborhood}
                  onChange={(e) => setNeighborhood(e.target.value)}
                  placeholder="Ex: Centro"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-slate-200 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                  Forma de Pagamento
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-slate-200 focus:outline-none focus:border-amber-500"
                >
                  <option value="PIX">PIX (Chave gerada no Zap)</option>
                  <option value="Cartão de Crédito/Débito">Cartão (Na entrega)</option>
                  <option value="Dinheiro">Dinheiro</option>
                </select>
              </div>

              <div className="pt-2 border-t border-slate-800 flex justify-between items-center">
                <span className="text-slate-300 font-bold text-xs">Total do Pedido:</span>
                <span className="text-lg font-black text-amber-400">R$ {totalCart.toFixed(2)}</span>
              </div>

              <button
                type="submit"
                className="w-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black py-3.5 rounded-2xl transition-all active:scale-95 flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 text-sm"
              >
                <span>Enviar Pedido pelo WhatsApp</span>
                <span>🚀</span>
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}