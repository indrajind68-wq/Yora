import React from 'react';
import { Navigate, useParams } from 'react-router-dom';

const BookingPage = () => {
  const { professionalId } = useParams();

  if (!professionalId) return <Navigate to="/user/professionals" replace />;

  // Legacy route support: /user/book/:professionalId -> /user/appointment/:professionalId
  return <Navigate to={`/user/appointment/${professionalId}`} replace />;
};

export default BookingPage;












