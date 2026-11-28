import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';

export default function Locate() {
  const { callId } = useParams();
  const [status, setStatus] = useState<'requesting' | 'sending' | 'success' | 'error'>('requesting');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!callId) {
      setStatus('error');
      setErrorMsg('ID de llamada no válido.');
      return;
    }

    if (!navigator.geolocation) {
      setStatus('error');
      setErrorMsg('La geolocalización no está soportada por tu navegador.');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        setStatus('sending');
        try {
          const res = await fetch('http://localhost:3000/api/location/update', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              callId,
              latitude: position.coords.latitude,
              longitude: position.coords.longitude,
              accuracy: position.coords.accuracy
            })
          });

          if (!res.ok) {
            throw new Error('Error al enviar la ubicación.');
          }

          setStatus('success');
        } catch (err: any) {
          setStatus('error');
          setErrorMsg(err.message || 'Error de red.');
        }
      },
      (error) => {
        setStatus('error');
        switch (error.code) {
          case error.PERMISSION_DENIED:
            setErrorMsg('Permiso de ubicación denegado. Por favor, actívelo para emergencias.');
            break;
          case error.POSITION_UNAVAILABLE:
            setErrorMsg('Información de ubicación no disponible.');
            break;
          case error.TIMEOUT:
            setErrorMsg('Tiempo de espera agotado.');
            break;
          default:
            setErrorMsg('Error desconocido al obtener ubicación.');
            break;
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  }, [callId]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 p-4 font-sans">
      <div className="max-w-md w-full bg-white rounded-lg shadow-xl p-8 text-center">
        <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6">
          <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
          </svg>
        </div>
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Emergencias 911</h1>
        
        {status === 'requesting' && (
          <div>
            <p className="text-gray-600 mb-4">Estamos obteniendo tu ubicación exacta para enviar ayuda...</p>
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600 mx-auto"></div>
          </div>
        )}

        {status === 'sending' && (
          <div>
            <p className="text-gray-600 mb-4">Enviando coordenadas al centro de mando...</p>
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600 mx-auto"></div>
          </div>
        )}

        {status === 'success' && (
          <div>
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <p className="text-green-600 font-semibold mb-2">Ubicación compartida con éxito.</p>
            <p className="text-gray-600 text-sm">La ayuda está en camino. Por favor, mantenga la calma.</p>
          </div>
        )}

        {status === 'error' && (
          <div>
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <p className="text-red-600 font-semibold mb-2">Hubo un problema.</p>
            <p className="text-gray-600 text-sm mb-6">{errorMsg}</p>
            <button 
              onClick={() => window.location.reload()}
              className="bg-red-600 hover:bg-red-700 text-white font-bold py-2 px-6 rounded focus:outline-none focus:shadow-outline transition duration-150"
            >
              Reintentar
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
