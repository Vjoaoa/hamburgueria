import React, { useState, useEffect, useRef } from 'react';
import { PRODUCTS as INITIAL_PRODUCTS } from './data/products';

// CONFIGURAÇÃO DA HAMBURGUERIA
const PHONE_NUMBER = '5531999999999';
const STORAGE_KEY = 'burger_house_products_v1';
const OWNER_PIN = '1234'; // SENHA DO DONO AQUI (Você pode mudar a senha)

const DEFAULT_IMAGE =
  'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=500&auto=format&fit=crop&q=60';

export default function App() {
  const [products, setProducts] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch {}
    return INITIAL_PRODUCTS.map((p) => ({ ...p, soldOut: false }));
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(products));
    } catch {}
  }, [products]);

  const [cart, setCart] = useState([]);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [optionQuantities, setOptionQuantities] = useState({});
  const [observation, setObservation] = useState('');

  // Segurança e Painel do Dono
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isOwnerPanelOpen, setIsOwnerPanelOpen] = useState(false);
  const [ownerTab, setOwnerTab] = useState('add'); // 'add' | 'items'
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

  const descriptionRef = useRef(null);
  const fileInputRef = useRef(null);

  // Validação da Senha
  const handleLoginOwner = (e) => {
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

  const resizeDescriptionArea = (el) => {
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.max(64, el.scrollHeight)}px`;
  };

  useEffect(() => {
    if (isOwnerPanelOpen && ownerTab === 'add' && descriptionRef.current) {
      resizeDescriptionArea(descriptionRef.current);
    }
  }, [isOwnerPanelOpen, ownerTab, newDescription]);

  const handleImageFile = (file) => {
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

  const handleDropPhoto = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingPhoto(false);
    const droppedFile = e.dataTransfer?.files?.[0];
    if (droppedFile) {
      handleImageFile(droppedFile);
    }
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

  const handleOpenProduct = (product) => {
    if (product.soldOut) return;
    setSelectedProduct(product);
    setOptionQuantities({});
    setObservation('');
  };

  const toggleSoldOut = (productId) => {
    setProducts((prev) =>
      prev.map((p) => (p.id === productId ? { ...p, soldOut: !p.soldOut } : p))
    );
  };

  const handleRemoveProduct = (productId) => {
    setProducts((prev) => prev.filter((p) => p.id !== productId));
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
  };

  const handleResetProducts = () => {
    setProducts(INITIAL_PRODUCTS.map((p) => ({ ...p, soldOut: false })));
  };

  const handleAddProduct = (e) => {
    e.preventDefault();
    const parsedPrice = parseFloat(String(newPrice).replace(',', '.'));
    if (!newName.trim() || isNaN(parsedPrice) || parsedPrice <= 0) {
      alert('Preencha o nome e um preço válido maior que zero.');
      return;
    }

    const created = {
      id: String(Date.now()),
      name: newName.trim(),
      description:
        newDescription.trim() ||
        'Preparado na hora com ingredientes selecionados.',
      price: parsedPrice,
      image: newImage.trim() || DEFAULT_IMAGE,
      category: newCategory,
      soldOut: false,
      options: [
        { id: `opt-bacon-${Date.now()}`, name: 'Bacon Extra', price: 4.0 },
        { id: `opt-carne-${Date.now()}`, name: 'Carne Extra', price: 8.0 },
      ],
    };

    setProducts((prev) => [created, ...prev]);
    setNewName('');
    setNewDescription('');
    setNewPrice('');
    setNewImage('');
    setSavedNotice(`"${created.name}" adicionado ao cardápio!`);
    if (descriptionRef.current) {
      descriptionRef.current.style.height = '64px';
    }
  };

  const changeOptionQty = (optionId, delta) => {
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

  const getOptionsTotal = (product, quantitiesMap) => {
    if (!product?.options?.length) return 0;
    return product.options.reduce((acc, opt) => {
      const qty = quantitiesMap[opt.id] || 0;
      return acc + opt.price * qty;
    }, 0);
  };

  const getSelectedOptionsList = (product, quantitiesMap) => {
    if (!product?.options?.length) return [];
    return product.options
      .map((opt) => ({
        ...opt,
        quantity: quantitiesMap[opt.id] || 0,
      }))
      .filter((item) => item.quantity > 0);
  };

  const addToCart = () => {
    const selectedList = getSelectedOptionsList(
      selectedProduct,
      optionQuantities
    );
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

  const removeFromCart = (cartId) => {
    setCart(cart.filter((item) => item.cartId !== cartId));
  };

  const handleSearchCep = async (rawCep) => {
    const cleanCep = rawCep.replace(/\D/g, '').slice(0, 8);
    const formattedCep =
      cleanCep.length > 5
        ? `${cleanCep.slice(0, 5)}-${cleanCep.slice(5)}`
        : cleanCep;
    setCep(formattedCep);
    setCepStatus('');

    if (cleanCep.length !== 8) return;

    setIsLoadingCep(true);
    try {
      const response = await fetch(
        `https://viacep.com.br/ws/${cleanCep}/json/`
      );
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

  const totalCart = cart.reduce((acc, item) => acc + item.totalPrice, 0);

  const buildFormattedAddress = () => {
    const mainPart = [street, number ? `nº ${number}` : '']
      .filter(Boolean)
      .join(', ');
    const compPart = complement ? ` (${complement})` : '';
    const areaPart = [
      neighborhood ? `Bairro ${neighborhood}` : '',
      cep ? `CEP ${cep}` : '',
    ]
      .filter(Boolean)
      .join(' - ');
    return `${mainPart}${compPart}${areaPart ? ` | ${areaPart}` : ''}`;
  };

  const handleSendOrder = (e) => {
    e.preventDefault();
    if (!customerName || !street || !number || !neighborhood) {
      alert('Por favor, preencha nome, rua, número e bairro!');
      return;
    }

    const fullAddress = buildFormattedAddress();
    let message = `🍔 *NOVO PEDIDO - CARDÁPIO DIGITAL*\n\n`;
    message += `*Cliente:* ${customerName}\n`;
    message += `*Endereço:* ${fullAddress}\n`;
    message += `*Pagamento:* ${paymentMethod}\n\n`;
    message += `*ITENS DO PEDIDO:*\n`;

    cart.forEach((item, index) => {
      message += `\n${index + 1}. *${
        item.product.name
      }* - R$ ${item.totalPrice.toFixed(2)}`;
      if (item.options.length > 0) {
        const formattedOpts = item.options
          .map((o) => `${o.quantity}x ${o.name}`)
          .join(', ');
        message += `\n   └ Adicionais: ${formattedOpts}`;
      }
      if (item.observation) {
        message += `\n   └ Obs: ${item.observation}`;
      }
    });

    message += `\n\n*TOTAL DO PEDIDO:* R$ ${totalCart.toFixed(2)}`;
    const encodedMessage = encodeURIComponent(message);
    window.open(
      `https://wa.me/${PHONE_NUMBER}?text=${encodedMessage}`,
      '_blank'
    );
  };

  const currentOptionsTotal = selectedProduct
    ? getOptionsTotal(selectedProduct, optionQuantities)
    : 0;

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 font-sans pb-32">
      {/* Header */}
      <header className="bg-slate-800 border-b border-slate-700 p-4 sticky top-0 z-10 shadow-md">
        <div className="max-w-xl mx-auto flex justify-between items-center gap-2">
          <div>
            <h1 className="text-xl font-bold text-amber-500">
              Burger House 🍔
            </h1>
            <p className="text-xs text-slate-400">Cardápio Digital Oficial</p>
          </div>
          <div className="flex items-center gap-2">
            <span className="bg-emerald-500/10 text-emerald-400 text-xs px-2.5 py-1 rounded-full font-medium border border-emerald-500/20">
              ● Aberto agora
            </span>
            <button
              type="button"
              onClick={() => {
                setPinError('');
                setInputPin('');
                setIsAuthModalOpen(true);
              }}
              className="bg-slate-700 hover:bg-slate-600 text-slate-100 text-xs px-3 py-1.5 rounded-lg font-semibold border border-slate-600 transition-colors"
            >
              🔒 Dono
            </button>
          </div>
        </div>
      </header>

      {/* Lista de Produtos */}
      <main className="max-w-xl mx-auto p-4 space-y-4">
        <h2 className="text-lg font-semibold text-slate-300">
          Escolha seu lanche
        </h2>
        <div className="grid gap-4">
          {products.map((product) => {
            const isSoldOut = Boolean(product.soldOut);
            return (
              <div
                key={product.id}
                onClick={() => handleOpenProduct(product)}
                className={`bg-slate-800 border rounded-xl p-3 flex gap-4 transition-all ${
                  isSoldOut
                    ? 'border-rose-500/30 opacity-65 cursor-not-allowed'
                    : 'border-slate-700/60 cursor-pointer hover:border-amber-500/50 active:scale-[0.99]'
                }`}
              >
                <img
                  src={product.image || DEFAULT_IMAGE}
                  alt={product.name}
                  className="w-24 h-24 object-cover rounded-lg bg-slate-700 flex-shrink-0"
                />
                <div className="flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-bold text-slate-100">
                        {product.name}
                      </h3>
                      {isSoldOut && (
                        <span className="bg-rose-500/20 text-rose-300 border border-rose-500/40 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full">
                          Esgotado
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-400 line-clamp-2 mt-1">
                      {product.description}
                    </p>
                  </div>
                  <span className="text-amber-500 font-bold text-sm">
                    {isSoldOut
                      ? 'Indisponível no momento'
                      : `R$ ${product.price.toFixed(2)}`}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </main>

      {/* Modal Autenticação do Dono */}
      {isAuthModalOpen && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-800 w-full max-w-sm rounded-2xl p-5 border border-slate-700 shadow-2xl">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold text-slate-100">
                🔒 Área Restrita
              </h3>
              <button
                onClick={() => setIsAuthModalOpen(false)}
                className="text-slate-400 hover:text-slate-200 text-xl font-bold"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-slate-400 mb-4">
              Digite a senha de administrador para gerenciar o cardápio.
            </p>

            <form onSubmit={handleLoginOwner} className="space-y-4">
              <div>
                <input
                  type="password"
                  required
                  value={inputPin}
                  onChange={(e) => setInputPin(e.target.value)}
                  placeholder="Digite a senha (Ex: 1234)"
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-3 text-center text-lg tracking-widest text-slate-100 focus:outline-none focus:border-amber-500"
                />
                {pinError && (
                  <p className="text-xs text-rose-400 mt-2 font-medium text-center">
                    {pinError}
                  </p>
                )}
              </div>

              <button
                type="submit"
                className="w-full bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold py-2.5 rounded-xl transition-all"
              >
                Acessar Painel
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Modal Painel do Dono com Abas */}
      {isOwnerPanelOpen && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-slate-800 w-full max-w-lg rounded-t-2xl sm:rounded-2xl max-h-[90vh] overflow-y-auto p-5 border border-slate-700">
            <div className="flex justify-between items-center mb-4">
              <div>
                <h3 className="text-lg font-bold text-slate-100">
                  Painel do Dono
                </h3>
                <p className="text-xs text-slate-400">
                  Gerencie o cadastro e os itens do cardápio
                </p>
              </div>
              <button
                onClick={() => setIsOwnerPanelOpen(false)}
                className="text-slate-400 hover:text-slate-200 text-xl font-bold"
              >
                ✕
              </button>
            </div>

            {/* Navegação por Abas */}
            <div className="grid grid-cols-2 gap-2 bg-slate-900 p-1 rounded-xl border border-slate-700 mb-5">
              <button
                type="button"
                onClick={() => {
                  setOwnerTab('add');
                  setSavedNotice('');
                }}
                className={`py-2 px-3 rounded-lg text-xs font-bold transition-all ${
                  ownerTab === 'add'
                    ? 'bg-amber-500 text-slate-950 shadow'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                + Adicionar ao Cardápio
              </button>

              <button
                type="button"
                onClick={() => {
                  setOwnerTab('items');
                  setSavedNotice('');
                }}
                className={`py-2 px-3 rounded-lg text-xs font-bold transition-all ${
                  ownerTab === 'items'
                    ? 'bg-amber-500 text-slate-950 shadow'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Itens Atuais ({products.length})
              </button>
            </div>

            {savedNotice && ownerTab === 'add' && (
              <div className="mb-4 bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-medium px-3 py-2 rounded-lg flex items-center justify-between gap-2">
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

            {/* ABA 1: ADICIONAR AO CARDÁPIO */}
            {ownerTab === 'add' && (
              <form
                onSubmit={handleAddProduct}
                className="bg-slate-900/70 border border-slate-700 rounded-xl p-4 space-y-3"
              >
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase mb-1">
                    Nome do Lanche
                  </label>
                  <input
                    type="text"
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="Ex: Monster Cheddar Burger"
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-sm text-slate-200 focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-400 uppercase mb-1">
                      Preço (R$)
                    </label>
                    <input
                      type="text"
                      inputMode="decimal"
                      required
                      value={newPrice}
                      onChange={(e) => setNewPrice(e.target.value)}
                      placeholder="Ex: 34.90"
                      className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-sm text-slate-200 focus:outline-none focus:border-amber-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-400 uppercase mb-1">
                      Categoria
                    </label>
                    <select
                      value={newCategory}
                      onChange={(e) => setNewCategory(e.target.value)}
                      className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-sm text-slate-200 focus:outline-none focus:border-amber-500"
                    >
                      <option value="Hambúrgueres">Hambúrgueres</option>
                      <option value="Porções">Porções</option>
                      <option value="Bebidas">Bebidas</option>
                      <option value="Combos">Combos</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase mb-1">
                    Descrição / Ingredientes
                  </label>
                  <textarea
                    ref={descriptionRef}
                    value={newDescription}
                    onChange={(e) => {
                      setNewDescription(e.target.value);
                      resizeDescriptionArea(e.target);
                    }}
                    placeholder="Ex: Pão brioche artesanal, 2 blends de 160g..."
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2.5 text-sm text-slate-200 focus:outline-none focus:border-amber-500 resize-none overflow-hidden min-h-[64px]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase mb-1">
                    Foto do Lanche (Clique ou Arraste a Imagem)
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
                    className={`border-2 border-dashed rounded-xl p-4 text-center cursor-pointer transition-all ${
                      isDraggingPhoto
                        ? 'border-amber-400 bg-amber-500/15'
                        : 'border-slate-600 bg-slate-800/70 hover:border-amber-500/70'
                    }`}
                  >
                    {newImage ? (
                      <div className="flex flex-col items-center gap-2">
                        <img
                          src={newImage}
                          alt="Prévia do lanche"
                          className="w-24 h-24 object-cover rounded-lg border border-slate-600"
                        />
                        <span className="text-xs text-emerald-400 font-medium">
                          Foto carregada! Clique para trocar.
                        </span>
                      </div>
                    ) : (
                      <div className="space-y-1">
                        <p className="text-sm font-semibold text-slate-200">
                          Arraste a foto aqui ou clique para escolher
                        </p>
                        <p className="text-xs text-slate-400">
                          PNG, JPG ou WEBP (se vazio, usa foto padrão)
                        </p>
                      </div>
                    )}
                  </div>

                  {newImage && (
                    <button
                      type="button"
                      onClick={() => setNewImage('')}
                      className="text-xs text-rose-400 hover:text-rose-300 mt-1.5 inline-block"
                    >
                      Remover foto selecionada
                    </button>
                  )}
                </div>

                <button
                  type="submit"
                  className="w-full bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold py-2.5 rounded-xl text-sm transition-all"
                >
                  Salvar no Cardápio
                </button>
              </form>
            )}

            {/* ABA 2: ITENS ATUAIS */}
            {ownerTab === 'items' && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                    Cardápio ({products.length}{' '}
                    {products.length === 1 ? 'item' : 'itens'})
                  </span>
                  <button
                    type="button"
                    onClick={handleResetProducts}
                    className="text-xs text-slate-400 hover:text-amber-400 underline"
                  >
                    Restaurar padrão
                  </button>
                </div>

                {products.map((prod) => (
                  <div
                    key={prod.id}
                    className="bg-slate-900/60 border border-slate-700 rounded-xl p-3 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-sm text-slate-100 truncate">
                        {prod.name}
                      </p>
                      <p className="text-xs text-amber-500 font-semibold">
                        R$ {Number(prod.price).toFixed(2)}{' '}
                        {prod.soldOut && (
                          <span className="text-rose-400 ml-1">• ESGOTADO</span>
                        )}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 flex-shrink-0">
                      <button
                        type="button"
                        onClick={() => toggleSoldOut(prod.id)}
                        className={`text-xs font-bold px-2.5 py-1.5 rounded-lg border transition-colors ${
                          prod.soldOut
                            ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/25'
                            : 'bg-amber-500/15 text-amber-300 border-amber-500/30 hover:bg-amber-500/25'
                        }`}
                      >
                        {prod.soldOut ? 'Disponível' : 'Esgotou'}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleRemoveProduct(prod.id)}
                        className="text-xs font-bold px-2.5 py-1.5 rounded-lg bg-rose-500/15 text-rose-300 border border-rose-500/30 hover:bg-rose-500/25 transition-colors"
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

      {/* Modal Produto */}
      {selectedProduct && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-slate-800 w-full max-w-lg rounded-t-2xl sm:rounded-2xl max-h-[90vh] overflow-y-auto p-5 border border-slate-700">
            <div className="flex justify-between items-start mb-4">
              <h3 className="text-lg font-bold text-slate-100">
                {selectedProduct.name}
              </h3>
              <button
                onClick={() => setSelectedProduct(null)}
                className="text-slate-400 hover:text-slate-200 text-xl font-bold"
              >
                ✕
              </button>
            </div>

            <p className="text-sm text-slate-300 mb-4">
              {selectedProduct.description}
            </p>

            {selectedProduct.options && selectedProduct.options.length > 0 && (
              <div className="mb-4">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                  Adicionais
                </h4>
                <div className="space-y-2">
                  {selectedProduct.options.map((opt) => {
                    const qty = optionQuantities[opt.id] || 0;
                    return (
                      <div
                        key={opt.id}
                        className="flex items-center justify-between p-3 bg-slate-700/40 rounded-lg border border-slate-700"
                      >
                        <div>
                          <span className="text-sm text-slate-200 block">
                            {opt.name}
                          </span>
                          <span className="text-xs text-amber-400 font-medium">
                            +R$ {opt.price.toFixed(2)} cada
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => changeOptionQty(opt.id, -1)}
                            disabled={qty === 0}
                            className="w-8 h-8 rounded-lg bg-slate-900 border border-slate-600 text-slate-200 font-bold flex items-center justify-center disabled:opacity-35 disabled:cursor-not-allowed hover:border-amber-500 transition-colors"
                          >
                            -
                          </button>
                          <span className="w-6 text-center text-sm font-bold text-slate-100">
                            {qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => changeOptionQty(opt.id, 1)}
                            className="w-8 h-8 rounded-lg bg-amber-500 text-slate-950 font-bold flex items-center justify-center hover:bg-amber-400 transition-colors"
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

            <div className="mb-6">
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                Observação
              </h4>
              <textarea
                value={observation}
                onChange={(e) => setObservation(e.target.value)}
                placeholder="Ex: Tirar a cebola, maionese à parte..."
                className="w-full bg-slate-900 border border-slate-700 rounded-lg p-3 text-sm text-slate-200 focus:outline-none focus:border-amber-500"
                rows="2"
              />
            </div>

            <button
              onClick={addToCart}
              className="w-full bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold py-3 rounded-xl transition-all"
            >
              Adicionar ao Carrinho • R${' '}
              {(selectedProduct.price + currentOptionsTotal).toFixed(2)}
            </button>
          </div>
        </div>
      )}

      {/* Barra Fixa Carrinho */}
      {cart.length > 0 && !isCheckoutOpen && (
        <div className="fixed bottom-0 inset-x-0 bg-slate-800/95 backdrop-blur-md border-t border-slate-700 p-4 z-40">
          <div className="max-w-xl mx-auto flex items-center justify-between gap-4">
            <div>
              <p className="text-xs text-slate-400">
                {cart.length} {cart.length === 1 ? 'item' : 'itens'} no carrinho
              </p>
              <p className="text-lg font-bold text-amber-500">
                R$ {totalCart.toFixed(2)}
              </p>
            </div>
            <button
              onClick={() => setIsCheckoutOpen(true)}
              className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold px-6 py-3 rounded-xl transition-all"
            >
              Ver Carrinho & Finalizar
            </button>
          </div>
        </div>
      )}

      {/* Modal Checkout */}
      {isCheckoutOpen && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-slate-800 w-full max-w-lg rounded-t-2xl sm:rounded-2xl max-h-[90vh] overflow-y-auto p-5 border border-slate-700">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold text-slate-100">Seu Pedido</h3>
              <button
                onClick={() => setIsCheckoutOpen(false)}
                className="text-slate-400 hover:text-slate-200 text-xl font-bold"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 mb-6">
              {cart.map((item) => (
                <div
                  key={item.cartId}
                  className="bg-slate-900/60 p-3 rounded-lg border border-slate-700 flex justify-between items-start"
                >
                  <div>
                    <h5 className="font-bold text-slate-200 text-sm">
                      {item.product.name}
                    </h5>
                    {item.options.length > 0 && (
                      <p className="text-xs text-slate-400">
                        +{' '}
                        {item.options
                          .map((o) => `${o.quantity}x ${o.name}`)
                          .join(', ')}
                      </p>
                    )}
                    {item.observation && (
                      <p className="text-xs text-amber-400/80 italic mt-1">
                        Obs: {item.observation}
                      </p>
                    )}
                    <span className="text-amber-500 font-bold text-xs mt-1 block">
                      R$ {item.totalPrice.toFixed(2)}
                    </span>
                  </div>
                  <button
                    onClick={() => removeFromCart(item.cartId)}
                    className="text-rose-400 hover:text-rose-300 text-xs font-semibold p-1"
                  >
                    Remover
                  </button>
                </div>
              ))}
            </div>

            <form onSubmit={handleSendOrder} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase mb-1">
                  Seu Nome
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Ex: João Silva"
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-sm text-slate-200 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase mb-1">
                  CEP
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={cep}
                  onChange={(e) => handleSearchCep(e.target.value)}
                  placeholder="00000-000"
                  maxLength={9}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-sm text-slate-200 focus:outline-none focus:border-amber-500"
                />
                {isLoadingCep && (
                  <p className="text-xs text-amber-400 mt-1">Buscando CEP...</p>
                )}
                {!isLoadingCep && cepStatus && (
                  <p className="text-xs text-slate-400 mt-1">{cepStatus}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase mb-1">
                  Rua / Logradouro
                </label>
                <input
                  type="text"
                  required
                  value={street}
                  onChange={(e) => setStreet(e.target.value)}
                  placeholder="Rua, Avenida..."
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-sm text-slate-200 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase mb-1">
                    Número
                  </label>
                  <input
                    type="text"
                    required
                    value={number}
                    onChange={(e) => setNumber(e.target.value)}
                    placeholder="Ex: 120"
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-sm text-slate-200 focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase mb-1">
                    Complemento
                  </label>
                  <input
                    type="text"
                    value={complement}
                    onChange={(e) => setComplement(e.target.value)}
                    placeholder="Ex: Apto 302, Bloco B"
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-sm text-slate-200 focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase mb-1">
                  Bairro
                </label>
                <input
                  type="text"
                  required
                  value={neighborhood}
                  onChange={(e) => setNeighborhood(e.target.value)}
                  placeholder="Ex: Centro"
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-sm text-slate-200 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase mb-1">
                  Forma de Pagamento
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-sm text-slate-200 focus:outline-none focus:border-amber-500"
                >
                  <option value="PIX">PIX (Chave gerada no Zap)</option>
                  <option value="Cartão de Crédito/Débito">
                    Cartão (Na entrega)
                  </option>
                  <option value="Dinheiro">Dinheiro</option>
                </select>
              </div>

              <div className="pt-2 border-t border-slate-700 flex justify-between items-center">
                <span className="text-slate-300 font-bold">Total:</span>
                <span className="text-xl font-bold text-amber-500">
                  R$ {totalCart.toFixed(2)}
                </span>
              </div>

              <button
                type="submit"
                className="w-full bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold py-3 rounded-xl transition-all flex items-center justify-center gap-2"
              >
                <span>Enviar Pedido pelo WhatsApp</span>
                <span className="text-lg">🚀</span>
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
