import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

import Login from './pages/Login';
import NotFound from './pages/NotFound';
import Forbidden from './pages/Forbidden';

import AppLayout from './components/AppLayout';

import Dashboard from './pages/dashboard/Dashboard';
import GreenlandList from './pages/greenland/GreenlandList';
import GreenlandDetail from './pages/greenland/GreenlandDetail';
import PlantsLibrary from './pages/plants/PlantsLibrary';
import WorkOrderList from './pages/workorders/WorkOrderList';
import WorkOrderDetail from './pages/workorders/WorkOrderDetail';
import PestAlertList from './pages/pest-disease/PestAlertList';
import PestAlertDetail from './pages/pest-disease/PestAlertDetail';
import EquipmentList from './pages/equipment/EquipmentList';
import RepairOrders from './pages/equipment/RepairOrders';
import CostCenter from './pages/cost/CostCenter';
import UserManagement from './pages/system/UserManagement';
import PermissionsConfig from './pages/system/PermissionsConfig';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/forbidden" element={<Forbidden />} />
        
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        
        <Route element={<AppLayout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          
          <Route path="/greenland" element={<GreenlandList />} />
          <Route path="/greenland/:id" element={<GreenlandDetail />} />
          
          <Route path="/plants" element={<PlantsLibrary />} />
          
          <Route path="/workorders" element={<WorkOrderList />} />
          <Route path="/workorders/:id" element={<WorkOrderDetail />} />
          
          <Route path="/pest-disease" element={<PestAlertList />} />
          <Route path="/pest-disease/:id" element={<PestAlertDetail />} />
          
          <Route path="/equipment" element={<EquipmentList />} />
          <Route path="/equipment/repair-orders" element={<RepairOrders />} />
          <Route path="/equipment/:id" element={<EquipmentList />} />
          
          <Route path="/cost" element={<CostCenter />} />
          
          <Route path="/system/users" element={<UserManagement />} />
          <Route path="/system/permissions" element={<PermissionsConfig />} />
        </Route>
        
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  );
}
