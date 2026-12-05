import { Route, Routes } from 'react-router-dom';
import { DashLayout, PublicLayout, RequireRole } from './components/Layouts';
import Home from './pages/Home';
import { DestinationDetail, DestinationList } from './pages/Destinations';
import { PackageDetail, PackageList } from './pages/Packages';
import { About, Contact, NotFound } from './pages/Static';
import { Forgot, Login, ProfilePage, Register } from './pages/Auth';
import Planner from './pages/Planner';
import BudgetManager, { BudgetPage } from './pages/Budget';
import Assistant from './pages/Assistant';
import Booking, { BookingConfirmation } from './pages/Booking';
import { MyTrips, Saved, TravellerBookings, TravellerOverview } from './pages/Traveller';
import { OrganizerAnalytics, OrganizerBookings, OrganizerOverview, OrganizerPackages, PackageForm } from './pages/Organizer';
import { AdminBookings, AdminDestinations, AdminOrganizers, AdminOverview, AdminPackages, AdminReports, AdminReviews, AdminUsers } from './pages/Admin';

export default function App() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/destinations" element={<DestinationList />} />
        <Route path="/destinations/:id" element={<DestinationDetail />} />
        <Route path="/packages" element={<PackageList />} />
        <Route path="/packages/:id" element={<PackageDetail />} />
        <Route path="/about" element={<About />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/planner" element={<Planner />} />
        <Route path="/budget" element={<BudgetPage />} />
        <Route path="/assistant" element={<Assistant />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<Forgot />} />
        <Route path="/profile" element={<RequireRole><div className="container-x py-10"><ProfilePage /></div></RequireRole>} />
        <Route path="/book/:id" element={<Booking />} />
        <Route path="/booking/confirmation/:id" element={<RequireRole><BookingConfirmation /></RequireRole>} />
        <Route path="*" element={<NotFound />} />
      </Route>

      <Route path="/dashboard" element={<RequireRole role="traveller"><DashLayout role="traveller" /></RequireRole>}>
        <Route index element={<TravellerOverview />} />
        <Route path="my-trips" element={<MyTrips />} />
        <Route path="bookings" element={<TravellerBookings />} />
        <Route path="saved" element={<Saved />} />
        <Route path="budget" element={<BudgetManager />} />
        <Route path="profile" element={<ProfilePage />} />
      </Route>

      <Route path="/organizer" element={<RequireRole role="organizer"><DashLayout role="organizer" /></RequireRole>}>
        <Route index element={<OrganizerOverview />} />
        <Route path="packages" element={<OrganizerPackages />} />
        <Route path="packages/create" element={<PackageForm />} />
        <Route path="packages/:id/edit" element={<PackageForm />} />
        <Route path="bookings" element={<OrganizerBookings />} />
        <Route path="analytics" element={<OrganizerAnalytics />} />
        <Route path="profile" element={<ProfilePage />} />
      </Route>

      <Route path="/admin" element={<RequireRole role="admin"><DashLayout role="admin" /></RequireRole>}>
        <Route index element={<AdminOverview />} />
        <Route path="users" element={<AdminUsers />} />
        <Route path="organizers" element={<AdminOrganizers />} />
        <Route path="packages" element={<AdminPackages />} />
        <Route path="bookings" element={<AdminBookings />} />
        <Route path="destinations" element={<AdminDestinations />} />
        <Route path="reviews" element={<AdminReviews />} />
        <Route path="reports" element={<AdminReports />} />
      </Route>
    </Routes>
  );
}
