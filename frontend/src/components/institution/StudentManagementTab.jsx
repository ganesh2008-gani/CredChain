import { useCallback, useEffect, useState } from 'react';
import {
  Award,
  Edit3,
  Eye,
  FilePlus2,
  Search,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  createInstitutionStudent,
  fetchInstitutionStudentDetails,
  fetchInstitutionStudents,
  updateInstitutionStudent,
} from '../../services/apiClient.js';
import { DatabaseStatusBadge } from '../common/CertificateStatusBadge.jsx';

const EMPTY_FORM = {
  fullName: '',
  studentCode: '',
  email: '',
  department: '',
  course: '',
  graduationYear: new Date().getFullYear(),
};

export default function StudentManagementTab({
  token,
  onNotify,
  onIssueForStudent,
  onDataChanged,
}) {
  const [students, setStudents] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [courses, setCourses] = useState([]);
  const [search, setSearch] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('all');
  const [courseFilter, setCourseFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Add/Edit modal state
  const [formOpen, setFormOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  // Profile drawer/modal state
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileData, setProfileData] = useState(null);

  const loadStudents = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchInstitutionStudents(token, {
        search,
        department: departmentFilter,
        course: courseFilter,
      });
      setStudents(res.students || []);
      setDepartments(res.filters?.departments || []);
      setCourses(res.filters?.courses || []);
    } catch (err) {
      setError(err.message || 'Failed to load students.');
    } finally {
      setLoading(false);
    }
  }, [token, search, departmentFilter, courseFilter]);

  useEffect(() => {
    loadStudents();
  }, [loadStudents]);

  const openAddModal = () => {
    setEditingStudent(null);
    setFormData(EMPTY_FORM);
    setFormError('');
    setFormOpen(true);
  };

  const openEditModal = (student) => {
    setEditingStudent(student);
    setFormData({
      fullName: student.fullName,
      studentCode: student.studentCode,
      email: student.email,
      department: student.department,
      course: student.course,
      graduationYear: student.graduationYear,
    });
    setFormError('');
    setFormOpen(true);
  };

  const openProfileModal = async (studentId) => {
    setProfileModalOpen(true);
    setProfileLoading(true);
    setProfileData(null);
    try {
      const res = await fetchInstitutionStudentDetails(token, studentId);
      setProfileData(res);
    } catch (err) {
      onNotify({ type: 'error', message: err.message || 'Failed to load student profile.' });
      setProfileModalOpen(false);
    } finally {
      setProfileLoading(false);
    }
  };

  const handleSaveStudent = async (event) => {
    event.preventDefault();
    setFormError('');

    if (
      !formData.fullName.trim() ||
      !formData.studentCode.trim() ||
      !formData.email.trim() ||
      !formData.department.trim() ||
      !formData.course.trim()
    ) {
      setFormError('All student fields are required.');
      return;
    }

    const year = Number(formData.graduationYear);
    if (!Number.isInteger(year) || year < 1950 || year > 2100) {
      setFormError('Graduation year must be between 1950 and 2100.');
      return;
    }

    setSaving(true);
    try {
      if (editingStudent) {
        await updateInstitutionStudent(token, editingStudent.id, {
          ...formData,
          graduationYear: year,
        });
        onNotify({
          type: 'success',
          message: `Updated student "${formData.fullName.trim()}".`,
        });
      } else {
        await createInstitutionStudent(token, {
          ...formData,
          graduationYear: year,
        });
        onNotify({
          type: 'success',
          message: `Registered student "${formData.fullName.trim()}".`,
        });
      }
      setFormOpen(false);
      await loadStudents();
      onDataChanged?.();
    } catch (err) {
      setFormError(err.message || 'Unable to save student record.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs lg:flex-row lg:items-center">
        <div className="flex flex-1 flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search students by name, ID, or email..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none"
            />
          </div>

          <select
            aria-label="Filter by department"
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-700 focus:border-blue-500 focus:outline-none"
          >
            <option value="all">All Departments</option>
            {departments.map((dept) => (
              <option key={dept} value={dept}>
                {dept}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by course"
            value={courseFilter}
            onChange={(e) => setCourseFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-700 focus:border-blue-500 focus:outline-none"
          >
            <option value="all">All Courses</option>
            {courses.map((course) => (
              <option key={course} value={course}>
                {course}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:from-blue-500 hover:to-violet-500"
        >
          <UserPlus className="h-4 w-4" aria-hidden="true" />
          <span>Add Student</span>
        </button>
      </div>

      {/* Students Table */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs">
        {loading ? (
          <div className="p-8 text-center text-xs text-slate-500">
            Loading institution students...
          </div>
        ) : error ? (
          <div className="p-6 text-center text-xs text-rose-700">{error}</div>
        ) : students.length === 0 ? (
          <div className="p-10 text-center">
            <Users className="mx-auto h-8 w-8 text-slate-400" aria-hidden="true" />
            <p className="mt-3 text-sm font-semibold text-slate-800">
              No students match your filters
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Adjust your search filters or register a new student.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-3.5">Student</th>
                  <th className="px-4 py-3.5">Student ID</th>
                  <th className="px-4 py-3.5">Department &amp; Course</th>
                  <th className="px-4 py-3.5">Grad Year</th>
                  <th className="px-4 py-3.5">Certificates</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {students.map((stu) => (
                  <tr key={stu.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <p className="font-bold text-slate-950">{stu.fullName}</p>
                      <p className="text-[11px] text-slate-500">{stu.email}</p>
                    </td>
                    <td className="px-4 py-3.5 font-mono font-semibold text-blue-700">
                      {stu.studentCode}
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-slate-800">{stu.department}</p>
                      <p className="text-[11px] text-slate-500">{stu.course}</p>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-slate-700">
                      {stu.graduationYear}
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="inline-flex items-center gap-1 rounded-full bg-violet-50 px-2.5 py-0.5 font-semibold text-violet-700">
                        <Award className="h-3 w-3" aria-hidden="true" />
                        {stu.certificateCount}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => openProfileModal(stu.id)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Profile</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(stu)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:border-violet-300 hover:bg-violet-50 hover:text-violet-700"
                        >
                          <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onIssueForStudent(stu)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-blue-600 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-blue-700"
                        >
                          <FilePlus2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Issue</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Student Modal */}
      {formOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="student-form-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs"
          onClick={() => !saving && setFormOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h2 id="student-form-title" className="text-base font-bold text-slate-950">
                {editingStudent ? 'Edit Student Details' : 'Register New Student'}
              </h2>
              <button
                type="button"
                disabled={saving}
                onClick={() => setFormOpen(false)}
                className="cursor-pointer rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSaveStudent} className="mt-5 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.fullName}
                    onChange={(e) =>
                      setFormData((p) => ({ ...p, fullName: e.target.value }))
                    }
                    placeholder="e.g. Neha Kulkarni"
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-blue-500 focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Student ID *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.studentCode}
                    onChange={(e) =>
                      setFormData((p) => ({ ...p, studentCode: e.target.value }))
                    }
                    placeholder="e.g. STU-2026-0912"
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm focus:border-blue-500 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Academic Email *
                </label>
                <input
                  type="email"
                  required
                  value={formData.email}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, email: e.target.value }))
                  }
                  placeholder="student@pacifictech.edu"
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-blue-500 focus:bg-white focus:outline-none"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Department *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.department}
                    onChange={(e) =>
                      setFormData((p) => ({ ...p, department: e.target.value }))
                    }
                    placeholder="e.g. Computer Science"
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-blue-500 focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Graduation Year *
                  </label>
                  <input
                    type="number"
                    required
                    min={1950}
                    max={2100}
                    value={formData.graduationYear}
                    onChange={(e) =>
                      setFormData((p) => ({ ...p, graduationYear: e.target.value }))
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-blue-500 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Degree / Course *
                </label>
                <input
                  type="text"
                  required
                  value={formData.course}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, course: e.target.value }))
                  }
                  placeholder="e.g. B.Tech in Computer Science & Engineering"
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-blue-500 focus:bg-white focus:outline-none"
                />
              </div>

              {formError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                  {formError}
                </div>
              )}

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setFormOpen(false)}
                  className="cursor-pointer rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="cursor-pointer rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  {saving
                    ? 'Saving...'
                    : editingStudent
                      ? 'Save Changes'
                      : 'Add Student'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Student Profile & Issued Certificates Modal */}
      {profileModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs"
          onClick={() => setProfileModalOpen(false)}
        >
          <div
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
                  Student Academic Profile
                </span>
                <h2 className="mt-1 text-lg font-bold text-slate-950">
                  {profileData?.student?.fullName || 'Loading profile...'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setProfileModalOpen(false)}
                className="cursor-pointer rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {profileLoading ? (
              <p className="py-10 text-center text-xs text-slate-500">
                Loading student details and certificates...
              </p>
            ) : (
              profileData?.student && (
                <div className="mt-5 space-y-6">
                  <div className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs sm:grid-cols-2">
                    <div>
                      <span className="text-slate-500">Student ID</span>
                      <p className="font-mono font-bold text-slate-900">
                        {profileData.student.studentCode}
                      </p>
                    </div>
                    <div>
                      <span className="text-slate-500">Email</span>
                      <p className="font-semibold text-slate-900">
                        {profileData.student.email}
                      </p>
                    </div>
                    <div>
                      <span className="text-slate-500">Department</span>
                      <p className="font-semibold text-slate-900">
                        {profileData.student.department}
                      </p>
                    </div>
                    <div>
                      <span className="text-slate-500">Degree / Course</span>
                      <p className="font-semibold text-slate-900">
                        {profileData.student.course}
                      </p>
                    </div>
                    <div>
                      <span className="text-slate-500">Graduation Year</span>
                      <p className="font-mono font-semibold text-slate-900">
                        {profileData.student.graduationYear}
                      </p>
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-bold text-slate-950">
                        Issued &amp; Recorded Certificates ({profileData.certificates.length})
                      </h3>
                      <button
                        type="button"
                        onClick={() => {
                          setProfileModalOpen(false);
                          onIssueForStudent(profileData.student);
                        }}
                        className="cursor-pointer text-xs font-semibold text-blue-600 hover:text-violet-600"
                      >
                        + Issue Certificate
                      </button>
                    </div>

                    {profileData.certificates.length === 0 ? (
                      <p className="mt-3 rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">
                        No certificates issued for this student yet.
                      </p>
                    ) : (
                      <div className="mt-3 space-y-2.5">
                        {profileData.certificates.map((cert) => (
                          <div
                            key={cert.id}
                            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-3.5 text-xs"
                          >
                            <div>
                              <p className="font-bold text-slate-900">
                                {cert.degreeTitle}
                              </p>
                              <p className="mt-0.5 text-slate-500">
                                <span className="font-mono">{cert.certificateCode}</span> ·{' '}
                                {cert.certificateType} · {cert.grade}
                              </p>
                            </div>
                            <DatabaseStatusBadge status={cert.status} />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )
            )}
          </div>
        </div>
      )}
    </div>
  );
}
