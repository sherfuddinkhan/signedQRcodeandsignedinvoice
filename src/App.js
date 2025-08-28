import React, { useState, useEffect } from 'react';

// Reusable QR code generation function
const generateQRCode = (containerId, data) => {
  const container = document.getElementById(containerId);
  if (!container || !window.QRCode) {
    console.error(`Container element with ID ${containerId} not found or QR code library not loaded.`);
    return;
  }
  if (!data) {
    container.innerHTML = '';
    return;
  }
  container.innerHTML = '';
  try {
    new window.QRCode(container, {
      text: typeof data === 'string' ? data : JSON.stringify(data),
      width: 256,
      height: 256,
      colorDark: '#000000',
      colorLight: '#ffffff',
      correctLevel: window.QRCode.CorrectLevel.H,
    });
  } catch (e) {
    console.error('Failed to generate QR code:', e.message);
  }
};

// Copy to clipboard function
const copyToClipboard = (text) => {
  const el = document.createElement('textarea');
  el.value = text;
  document.body.appendChild(el);
  el.select();
  document.execCommand('copy');
  document.body.removeChild(el);
  const messageBox = document.createElement('div');
  messageBox.textContent = 'Copied to clipboard!';
  messageBox.className = 'fixed bottom-5 left-1/2 -translate-x-1/2 bg-blue-500 text-white py-2 px-4 rounded-lg shadow-xl animate-fade-in-up';
  document.body.appendChild(messageBox);
  setTimeout(() => messageBox.remove(), 2000);
};

// Main App Component
const App = () => {
  const [currentMode, setCurrentMode] = useState('decoder');
  const [invoiceJwt, setInvoiceJwt] = useState('');
  const [qrcodeJwt, setQrcodeJwt] = useState('');
  const [decodedInvoiceData, setDecodedInvoiceData] = useState(null);
  const [decodedQrCodeData, setDecodedQrCodeData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Decode JWT payload
  const decodeJwt = (token) => {
    if (!token) return null;
    try {
      const parts = token.split('.');
      if (parts.length !== 3) throw new Error('Invalid JWT');
      const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
      const decodedString = atob(base64)
        .split('')
        .filter((char) => {
          const code = char.charCodeAt(0);
          return (code >= 32 && code <= 126) || code === 10 || code === 13;
        })
        .join('');
      let payload = JSON.parse(decodedString);
      if (payload.data) {
        try {
          payload = JSON.parse(payload.data);
        } catch (e) {
          console.warn('Failed to parse nested data:', e.message);
        }
      }
      payload.AddlDocDtls = Array.isArray(payload.AddlDocDtls) ? payload.AddlDocDtls : [];
      payload.ExpDtls = typeof payload.ExpDtls === 'object' && payload.ExpDtls !== null ? payload.ExpDtls : {};
      return payload;
    } catch (e) {
      console.error('Failed to decode JWT:', e.message);
      return null;
    }
  };

  // Handle JWT decoding submission
  const handleDecodeSubmit = (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setDecodedInvoiceData(null);
    setDecodedQrCodeData(null);
    if (!invoiceJwt && !qrcodeJwt) {
      setError('Please provide at least one JWT to decode.');
      setLoading(false);
      return;
    }
    const invoiceData = invoiceJwt ? decodeJwt(invoiceJwt) : null;
    const qrcodeData = qrcodeJwt ? decodeJwt(qrcodeJwt) : null;
    if (invoiceJwt && !invoiceData) {
      setError('Failed to decode Signed Invoice JWT.');
    }
    if (qrcodeJwt && !qrcodeData) {
      setError((prev) => (prev ? prev + ' ' : '') + 'Failed to decode QR Code JWT.');
    }
    setDecodedInvoiceData(invoiceData);
    setDecodedQrCodeData(qrcodeData);
    setLoading(false);
  };

  // UseEffect for QR code generation in Decoder mode
  useEffect(() => {
    if (currentMode === 'decoder' && decodedQrCodeData && qrcodeJwt) {
      generateQRCode('qrcode-container', qrcodeJwt);
    } else if (currentMode === 'decoder') {
      generateQRCode('qrcode-container', null);
    }
  }, [currentMode, decodedQrCodeData, qrcodeJwt]);

  // Render content based on mode
  const renderContent = () => {
    if (currentMode === 'decoder') {
      return (
        <div className="space-y-8">
          <div className="bg-white rounded-xl shadow-2xl p-6">
            <h2 className="text-2xl font-bold mb-4 text-blue-800">Enter JWTs</h2>
            <form onSubmit={handleDecodeSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">Signed Invoice JWT</label>
                <textarea
                  id="invoice-jwt"
                  className="mt-1 w-full p-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                  rows="4"
                  placeholder="Paste your Signed Invoice JWT here"
                  value={invoiceJwt}
                  onChange={(e) => setInvoiceJwt(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Signed QR Code JWT</label>
                <textarea
                  id="qrcode-jwt"
                  className="mt-1 w-full p-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                  rows="4"
                  placeholder="Paste your Signed QR Code JWT here"
                  value={qrcodeJwt}
                  onChange={(e) => setQrcodeJwt(e.target.value)}
                />
              </div>
              <button
                type="submit"
                className="w-full bg-blue-500 hover:bg-blue-600 text-white font-bold py-2 px-4 rounded-lg transition duration-200 disabled:opacity-50"
                disabled={loading}
              >
                {loading ? 'Decoding...' : 'Decode JWTs'}
              </button>
            </form>
            {error && <p className="mt-4 text-red-600 text-sm">{error}</p>}
          </div>
          {decodedInvoiceData || decodedQrCodeData ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {decodedInvoiceData && (
                <div className="bg-white rounded-xl shadow-2xl p-6 sm:p-8 transform transition-transform hover:scale-[1.01] flex-1">
                  <h2 className="text-3xl font-bold mb-4 text-blue-800 border-b-2 border-blue-200 pb-2">Signed Invoice Data</h2>
                  <pre className="bg-gray-100 p-4 rounded-lg text-xs md:text-sm overflow-auto max-h-96 whitespace-pre-wrap font-mono">
                    {JSON.stringify(decodedInvoiceData, null, 2)}
                  </pre>
                  <button
                    onClick={() => copyToClipboard(JSON.stringify(decodedInvoiceData, null, 2))}
                    className="mt-4 w-full bg-blue-500 hover:bg-blue-600 text-white font-bold py-2 px-4 rounded-lg transition duration-200"
                  >
                    Copy to Clipboard
                  </button>
                </div>
              )}
              {decodedQrCodeData && (
                <div className="bg-white rounded-xl shadow-2xl p-6 sm:p-8 transform transition-transform hover:scale-[1.01] flex-1">
                  <h2 className="text-3xl font-bold mb-4 text-emerald-800 border-b-2 border-emerald-200 pb-2">Signed QR Code Data</h2>
                  <div className="bg-gray-100 p-4 rounded-lg text-center">
                    <h3 className="text-lg font-semibold text-gray-700 mb-2">Generated QR Code</h3>
                    <div id="qrcode-container" className="flex justify-center items-center"></div>
                  </div>
                  <pre className="bg-gray-100 p-4 rounded-lg text-xs md:text-sm overflow-auto max-h-96 whitespace-pre-wrap font-mono mt-4">
                    {JSON.stringify(decodedQrCodeData, null, 2)}
                  </pre>
                  <button
                    onClick={() => copyToClipboard(JSON.stringify(decodedQrCodeData, null, 2))}
                    className="mt-4 w-full bg-emerald-500 hover:bg-emerald-600 text-white font-bold py-2 px-4 rounded-lg transition duration-200"
                  >
                    Copy to Clipboard
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center text-gray-500 mt-10">
              Enter JWTs above to decode and view data here.
            </div>
          )}
        </div>
      );
    } else if (currentMode === 'template') {
      // Default data if no decoded data is available
      const defaultData = {
        SellerGstin: '36AALCC6633K005',
        BuyerGstin: 'URP',
        DocNo: 'DOC/042989888',
        DocTyp: 'INV',
        DocDt: '25/08/2025',
        TotInvVal: 106200,
        ItemCnt: 1,
        MainHsnCode: '1001',
        Irn: '5187589e7e0aca3d6feb0fc3d1e6e617f32c3db939683811cab6e35b016cacf8',
        IrnDt: '2025-08-26 17:07:41',
        AddlDocDtls: [],
        ExpDtls: {},
      };
      const templateData = decodedQrCodeData || defaultData;

      // Calculate Taxable Value and Total Tax (using GST rate from JSON if available)
      const gstRate = decodedQrCodeData?.ItemList?.[0]?.GstRt ? decodedQrCodeData.ItemList[0].GstRt / 100 : 0.18;
      const taxableValue = templateData.TotInvVal / (1 + gstRate);
      const totalTax = templateData.TotInvVal - taxableValue;

      // Dynamically extract item quantities and details from ItemList
      const itemList = decodedQrCodeData?.ItemList || [
        {
          Qty: 101,
          PrdDesc: 'Rice',
          HsnCd: '1001',
          TotAmt: taxableValue,
        },
      ];
      const items = itemList.map((item) => ({
        quantity: item.Qty || 0,
        description: item.PrdDesc || 'Unknown Item',
        hsnCode: item.HsnCd || templateData.MainHsnCode,
        totalAmount: item.TotAmt || taxableValue / itemList.length,
      }));

      // Calculate total quantity and unit price
      const totalQuantity = items.reduce((sum, item) => sum + item.quantity, 0);
      const unitPrice = totalQuantity > 0 ? taxableValue / totalQuantity : 0;

      return (
        <div className="bg-white rounded-xl shadow-2xl p-8 mb-8">
          <div className="flex flex-col md:flex-row md:justify-between md:items-center mb-8">
            <div className="mb-4 md:mb-0">
              <img
                src="https://placehold.co/150x50/e0e7ff/3f51b5?text=Company+Logo"
                alt="Company Logo"
                className="h-12 rounded-lg"
              />
            </div>
            <div className="text-left md:text-right">
              <h2 className="text-3xl font-extrabold text-blue-800">TAX INVOICE</h2>
              <p className="text-sm font-semibold text-gray-500">DECODED E-INVOICE VIEW</p>
            </div>
          </div>
          <div className="flex flex-col md:flex-row md:space-x-8">
            <div className="flex-1 space-y-8">
              <div className="border rounded-lg p-4 bg-gray-50">
                <h3 className="text-lg font-bold text-gray-700 mb-2">Supplier Details</h3>
                <p className="text-sm">
                  <span className="font-semibold text-gray-600">Name:</span> NIC company pvt ltd
                </p>
                <p className="text-sm">
                  <span className="font-semibold text-gray-600">GSTIN:</span> {templateData.SellerGstin}
                </p>
                <p className="text-sm">
                  <span className="font-semibold text-gray-600">Address:</span> 5th block, kuvempu layout
                </p>
                <p className="text-sm">
                  <span className="font-semibold text-gray-600">Place:</span> HYDERABAD
                </p>
                <p className="text-sm">
                  <span className="font-semibold text-gray-600">State:</span> 36 |{' '}
                  <span className="font-semibold text-gray-600">PIN:</span> 500001
                </p>
              </div>
              <div className="border rounded-lg p-4 bg-gray-50">
                <h3 className="text-lg font-bold text-gray-700 mb-2">Recipient Details</h3>
                <p className="text-sm">
                  <span className="font-semibold text-gray-600">Name:</span> XYZ company pvt ltd
                </p>
                <p className="text-sm">
                  <span className="font-semibold text-gray-600">GSTIN:</span> {templateData.BuyerGstin}
                </p>
                <p className="text-sm">
                  <span className="font-semibold text-gray-600">Address:</span> PO Box 12345, Dubai Main Road
                </p>
                <p className="text-sm">
                  <span className="font-semibold text-gray-600">Place:</span> DUBAI
                </p>
                <p className="text-sm">
                  <span className="font-semibold text-gray-600">State:</span> 96 |{' '}
                  <span className="font-semibold text-gray-600">PIN:</span> 999999
                </p>
              </div>
            </div>
            <div className="flex-1 space-y-8 mt-8 md:mt-0">
              <div className="border rounded-lg p-4 bg-gray-50">
                <h3 className="text-lg font-bold text-gray-700 mb-2">Invoice Details</h3>
                <p className="text-sm">
                  <span className="font-semibold text-gray-600">Invoice No:</span> {templateData.DocNo}
                </p>
                <p className="text-sm">
                  <span className="font-semibold text-gray-600">Invoice Date:</span> {templateData.DocDt}
                </p>
                <p className="text-sm">
                  <span className="font-semibold text-gray-600">Type:</span> {templateData.DocTyp}
                </p>
              </div>
              <div className="border rounded-lg p-4 bg-gray-50">
                <h3 className="text-lg font-bold text-gray-700 mb-2">IRN Details</h3>
                <p className="text-sm">
                  <span className="font-semibold text-gray-600">IRN:</span>{' '}
                  <span className="break-all">{templateData.Irn}</span>
                </p>
                <p className="text-sm">
                  <span className="font-semibold text-gray-600">IRN Date:</span> {templateData.IrnDt}
                </p>
              </div>
              <div className="border rounded-lg p-4 bg-gray-50 text-center flex flex-col items-center">
                <h3 className="text-lg font-bold text-gray-700 mb-2">QR Code (Example)</h3>
                <div id="template-qrcode-container" className="flex justify-center items-center"></div>
                <p className="text-xs text-gray-500 mt-2">Sample QR code based on decoded data</p>
              </div>
            </div>
          </div>
          <div className="border rounded-lg p-4 bg-gray-50 my-8">
            <h3 className="text-lg font-bold text-gray-700 mb-2">Item Details</h3>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-100">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      HSN
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Description
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Qty
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Total Amount
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {items.map((item, index) => (
                    <tr key={index}>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{item.hsnCode}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{item.description}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {item.quantity.toFixed(3)} PCS
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        ₹{item.totalAmount.toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <div className="border rounded-lg p-4 bg-gray-50">
            <h3 className="text-lg font-bold text-gray-700 mb-2">Value Summary</h3>
            <div className="text-sm">
              <p className="flex justify-between">
                <span className="font-semibold text-gray-600">Taxable Value:</span>{' '}
                <span>₹{taxableValue.toFixed(2)}</span>
              </p>
              <p className="flex justify-between">
                <span className="font-semibold text-gray-600">Total Tax:</span>{' '}
                <span>₹{totalTax.toFixed(2)}</span>
              </p>
              <div className="border-t border-gray-300 my-2"></div>
              <p className="flex justify-between text-lg font-bold text-blue-800">
                <span className="font-semibold text-gray-600">Total Invoice Value:</span>{' '}
                <span>₹{templateData.TotInvVal.toFixed(2)}</span>
              </p>
            </div>
          </div>
        </div>
      );
    }
  };

  // UseEffect for QR code generation in Template mode
  useEffect(() => {
    if (currentMode === 'template' && decodedQrCodeData) {
      generateQRCode('template-qrcode-container', decodedQrCodeData);
    } else if (currentMode === 'template') {
      generateQRCode('template-qrcode-container', {
        SellerGstin: '36AALCC6633K005',
        BuyerGstin: 'URP',
        DocNo: 'DOC/042989888',
        DocTyp: 'INV',
        DocDt: '25/08/2025',
        TotInvVal: 106200,
        ItemCnt: 1,
        MainHsnCode: '1001',
        Irn: '5187589e7e0aca3d6feb0fc3d1e6e617f32c3db939683811cab6e35b016cacf8',
        IrnDt: '2025-08-26 17:07:41',
      });
    }
  }, [currentMode, decodedQrCodeData]);

  return (
    <div className="min-h-screen bg-gray-100 p-4 sm:p-8 font-sans antialiased text-gray-800">
      <div className="max-w-7xl mx-auto">
        <header className="mb-8 text-center">
          <h1 className="text-4xl font-extrabold text-blue-900 mb-2">E-Invoice Decoder & Viewer</h1>
          <p className="text-xl text-gray-600">Decode and Explore E-Invoice Data</p>
        </header>
        <div className="flex justify-center space-x-4 mb-8">
          <button
            onClick={() => setCurrentMode('decoder')}
            className={`py-2 px-6 rounded-full text-sm font-medium transition-colors duration-200 ${currentMode === 'decoder' ? 'bg-blue-500 text-white shadow-lg' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'}`}
          >
            Decoder Mode
          </button>
          <button
            onClick={() => setCurrentMode('template')}
            className={`py-2 px-6 rounded-full text-sm font-medium transition-colors duration-200 ${currentMode === 'template' ? 'bg-blue-500 text-white shadow-lg' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'}`}
          >
            Template View
          </button>
        </div>
        {renderContent()}
      </div>
    </div>
  );
};

export default App;
