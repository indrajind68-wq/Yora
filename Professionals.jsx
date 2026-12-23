import React, { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import { Search, Loader2, Plus, ToggleRight, ToggleLeft, Trash2, X } from 'lucide-react';
import adminApi from '../../utils/adminApi';

const Professionals = () => {
  const [professionals, setProfessionals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    profession: 'doctor',
    specialization: '',
    experience: '',
    bio: ''
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchProfessionals();
  }, [pagination.page, search]);

  const fetchProfessionals = async () => {
    try {
      setLoading(true);
      const { data } = await adminApi.get(`/professionals?page=${pagination.page}&search=${search}`);
      setProfessionals(data.professionals);
      setPagination(data.pagination);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to fetch professionals');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleStatus = async (id, isActive) => {
    try {
      await adminApi.put(`/professionals/${id}/status`, { isActive: !isActive });
      toast.success('Status updated successfully');
      fetchProfessionals();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update status');
    }
  };

  const handleToggleVerification = async (id, isVerified) => {
    try {
      await adminApi.put(`/professionals/${id}/status`, { isVerified: !isVerified });
      toast.success(`Professional ${!isVerified ? 'verified' : 'unverified'} successfully`);
      fetchProfessionals();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update verification');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this professional?')) return;
    
    try {
      await adminApi.delete(`/professionals/${id}`);
      toast.success('Professional deleted successfully');
      fetchProfessionals();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to delete professional');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      setSubmitting(true);
      await adminApi.post('/professionals', formData);
      toast.success('Professional created successfully');
      setShowAddModal(false);
      setFormData({
        name: '',
        email: '',
        phone: '',
        password: '',
        profession: 'doctor',
        specialization: '',
        experience: '',
        bio: ''
      });
      fetchProfessionals();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to create professional');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Search & Add */}
      <div className="card">
        <div className="flex items-center gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search professionals by name, email, or specialization..."
              className="w-full pl-10 pr-4 py-3 bg-gray-800 border border-gray-700 rounded-lg focus:outline-none focus:border-blue-500"
            />
          </div>
          <button
            onClick={() => setShowAddModal(true)}
            className="btn-primary flex items-center gap-2 whitespace-nowrap"
          >
            <Plus /> Add Professional
          </button>
        </div>
      </div>

      {/* Professionals Table */}
      <div className="card">
        <h2 className="text-xl font-bold mb-6">All Professionals ({pagination.total})</h2>
        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="animate-spin text-4xl text-blue-500" />
          </div>
        ) : professionals.length === 0 ? (
          <p className="text-center text-gray-400 py-12">No professionals found</p>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-700">
                    <th className="text-left py-3 px-4">Name</th>
                    <th className="text-left py-3 px-4">Profession</th>
                    <th className="text-left py-3 px-4">Specialization</th>
                    <th className="text-left py-3 px-4">Earnings</th>
                    <th className="text-left py-3 px-4">Rating</th>
                    <th className="text-left py-3 px-4">Verified</th>
                    <th className="text-left py-3 px-4">Status</th>
                    <th className="text-right py-3 px-4">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {professionals.map((prof) => (
                    <tr key={prof._id} className="border-b border-gray-800 hover:bg-gray-800/50">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-green-500/20 rounded-full flex items-center justify-center">
                            <span className="text-green-500 font-bold">{prof.name[0].toUpperCase()}</span>
                          </div>
                          <div>
                            <p className="font-medium">{prof.name}</p>
                            <p className="text-xs text-gray-400">{prof.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 capitalize text-gray-400">{prof.profession}</td>
                      <td className="py-3 px-4 text-gray-400">{prof.specialization}</td>
                      <td className="py-3 px-4 text-green-500 font-medium">
                        ₹{prof.earnings?.total?.toLocaleString() || 0}
                      </td>
                      <td className="py-3 px-4">
                        <span className="text-yellow-500">⭐ {prof.rating?.average?.toFixed(1) || 0}</span>
                        <span className="text-xs text-gray-400 ml-1">({prof.rating?.count || 0})</span>
                      </td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-1 rounded-full text-xs ${
                          prof.isVerified ? 'bg-blue-500/20 text-blue-500' : 'bg-yellow-500/20 text-yellow-500'
                        }`}>
                          {prof.isVerified ? '✓ Verified' : '⏳ Pending'}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-1 rounded-full text-xs ${
                          prof.isActive ? 'bg-green-500/20 text-green-500' : 'bg-red-500/20 text-red-500'
                        }`}>
                          {prof.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => handleToggleVerification(prof._id, prof.isVerified)}
                            className={`p-2 rounded-lg transition-colors ${
                              prof.isVerified ? 'text-blue-500 hover:bg-blue-500/10' : 'text-yellow-500 hover:bg-yellow-500/10'
                            }`}
                            title={prof.isVerified ? 'Unverify Professional' : 'Verify Professional'}
                          >
                            {prof.isVerified ? '✓' : '⏳'}
                          </button>
                          <button
                            onClick={() => handleToggleStatus(prof._id, prof.isActive)}
                            className="p-2 text-blue-500 hover:bg-blue-500/10 rounded-lg transition-colors"
                            title={prof.isActive ? 'Deactivate' : 'Activate'}
                          >
                            {prof.isActive ? <ToggleRight /> : <ToggleLeft />}
                          </button>
                          <button
                            onClick={() => handleDelete(prof._id)}
                            className="p-2 text-red-500 hover:bg-red-500/10 rounded-lg transition-colors"
                            title="Delete Professional"
                          >
                            <Trash2 />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {pagination.pages > 1 && (
              <div className="flex items-center justify-center gap-2 mt-6">
                <button
                  onClick={() => setPagination({ ...pagination, page: pagination.page - 1 })}
                  disabled={pagination.page === 1}
                  className="px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg disabled:opacity-50"
                >
                  Previous
                </button>
                <span className="text-gray-400">
                  Page {pagination.page} of {pagination.pages}
                </span>
                <button
                  onClick={() => setPagination({ ...pagination, page: pagination.page + 1 })}
                  disabled={pagination.page === pagination.pages}
                  className="px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Add Professional Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
          <div className="bg-gray-900 rounded-lg max-w-2xl w-full border border-gray-700 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-gray-700">
              <h3 className="text-xl font-bold">Add New Professional</h3>
              <button onClick={() => setShowAddModal(false)} className="text-gray-400 hover:text-white">
                <X />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-gray-400 mb-2">Name *</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg focus:outline-none focus:border-blue-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm text-gray-400 mb-2">Email *</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg focus:outline-none focus:border-blue-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm text-gray-400 mb-2">Phone *</label>
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg focus:outline-none focus:border-blue-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm text-gray-400 mb-2">Password *</label>
                  <input
                    type="password"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    className="w-full px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg focus:outline-none focus:border-blue-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm text-gray-400 mb-2">Profession *</label>
                  <select
                    value={formData.profession}
                    onChange={(e) => setFormData({ ...formData, profession: e.target.value })}
                    className="w-full px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg focus:outline-none focus:border-blue-500"
                    required
                  >
                    <option value="doctor">Doctor</option>
                    <option value="lawyer">Lawyer</option>
                    <option value="ca">CA</option>
                    <option value="financial_planner">Financial Planner</option>
                    <option value="freelancer">Freelancer</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm text-gray-400 mb-2">Specialization *</label>
                  <input
                    type="text"
                    value={formData.specialization}
                    onChange={(e) => setFormData({ ...formData, specialization: e.target.value })}
                    className="w-full px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg focus:outline-none focus:border-blue-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm text-gray-400 mb-2">Experience (years) *</label>
                  <input
                    type="number"
                    value={formData.experience}
                    onChange={(e) => setFormData({ ...formData, experience: e.target.value })}
                    className="w-full px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg focus:outline-none focus:border-blue-500"
                    required
                    min="0"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-2">Bio</label>
                <textarea
                  value={formData.bio}
                  onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                  className="w-full px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg focus:outline-none focus:border-blue-500"
                  rows="3"
                />
              </div>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="flex-1 px-4 py-3 bg-gray-800 border border-gray-700 rounded-lg hover:border-gray-600 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 btn-primary"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="animate-spin mr-2" />
                      Creating...
                    </>
                  ) : (
                    'Create Professional'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Professionals;














