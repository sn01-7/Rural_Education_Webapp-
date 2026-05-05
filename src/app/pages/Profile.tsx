import { useNavigate } from "react-router";
import { 
  ArrowLeft, 
  User, 
  Mail, 
  Phone, 
  MapPin, 
  Calendar,
  Award,
  BookOpen,
  Clock,
  Trophy,
  Bell,
  Lock,
  Download,
  HelpCircle,
  LogOut,
  Edit,
  Camera
} from "lucide-react";

export default function Profile() {
  const navigate = useNavigate();
  const studentName = localStorage.getItem("studentName") || "Student";

  const handleLogout = () => {
    localStorage.removeItem("isAuthenticated");
    localStorage.removeItem("studentName");
    navigate("/");
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-blue-100">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-blue-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <button
              onClick={() => navigate("/dashboard")}
              className="flex items-center space-x-2 text-blue-700 hover:text-blue-900 transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
              <span className="font-medium">Back to Dashboard</span>
            </button>
            <h1 className="text-xl font-bold text-blue-900">My Profile</h1>
            <div className="w-24"></div> {/* Spacer for centering */}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="space-y-6">
          {/* Profile Header Card */}
          <div className="bg-white rounded-2xl shadow-sm border border-blue-100 overflow-hidden">
            {/* Cover Image */}
            <div className="h-32 bg-gradient-to-r from-blue-500 to-blue-700 relative">
              <div className="absolute inset-0 opacity-20">
                <div className="w-full h-full" style={{
                  backgroundImage: "url(\"data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E\")",
                }}></div>
              </div>
            </div>

            {/* Profile Info */}
            <div className="px-6 pb-6">
              <div className="flex flex-col sm:flex-row items-center sm:items-end -mt-16 sm:-mt-12 mb-4">
                {/* Avatar */}
                <div className="relative mb-4 sm:mb-0">
                  <div className="w-32 h-32 bg-gradient-to-br from-blue-400 to-blue-600 rounded-full flex items-center justify-center text-5xl text-white shadow-lg border-4 border-white">
                    👨‍🎓
                  </div>
                  <button className="absolute bottom-2 right-2 w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center text-white shadow-lg hover:bg-blue-700 transition-colors">
                    <Camera className="w-5 h-5" />
                  </button>
                </div>

                {/* Name and Actions */}
                <div className="sm:ml-6 flex-1 text-center sm:text-left">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <h2 className="text-2xl font-bold text-blue-900">{studentName}</h2>
                      <p className="text-blue-600">Student ID: STU2024001</p>
                    </div>
                    <button className="mt-3 sm:mt-0 px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors flex items-center space-x-2 mx-auto sm:mx-0">
                      <Edit className="w-4 h-4" />
                      <span>Edit Profile</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Quick Stats */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6">
                <div className="text-center p-4 bg-blue-50 rounded-lg">
                  <BookOpen className="w-6 h-6 text-blue-600 mx-auto mb-2" />
                  <p className="text-2xl font-bold text-blue-900">4</p>
                  <p className="text-sm text-blue-600">Subjects</p>
                </div>
                <div className="text-center p-4 bg-cyan-50 rounded-lg">
                  <Trophy className="w-6 h-6 text-cyan-600 mx-auto mb-2" />
                  <p className="text-2xl font-bold text-blue-900">12</p>
                  <p className="text-sm text-blue-600">Achievements</p>
                </div>
                <div className="text-center p-4 bg-green-50 rounded-lg">
                  <Award className="w-6 h-6 text-green-600 mx-auto mb-2" />
                  <p className="text-2xl font-bold text-blue-900">66%</p>
                  <p className="text-sm text-blue-600">Avg Progress</p>
                </div>
                <div className="text-center p-4 bg-purple-50 rounded-lg">
                  <Clock className="w-6 h-6 text-purple-600 mx-auto mb-2" />
                  <p className="text-2xl font-bold text-blue-900">42h</p>
                  <p className="text-sm text-blue-600">Learning Time</p>
                </div>
              </div>
            </div>
          </div>

          {/* Two Column Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left Column - Personal Info */}
            <div className="lg:col-span-2 space-y-6">
              {/* Personal Information */}
              <div className="bg-white rounded-xl shadow-sm border border-blue-100 p-6">
                <h3 className="text-lg font-bold text-blue-900 mb-4">Personal Information</h3>
                <div className="space-y-4">
                  <div className="flex items-start space-x-3">
                    <User className="w-5 h-5 text-blue-600 mt-0.5" />
                    <div className="flex-1">
                      <p className="text-sm text-blue-600">Full Name</p>
                      <p className="font-medium text-blue-900">{studentName}</p>
                    </div>
                  </div>
                  <div className="flex items-start space-x-3">
                    <Mail className="w-5 h-5 text-blue-600 mt-0.5" />
                    <div className="flex-1">
                      <p className="text-sm text-blue-600">Email Address</p>
                      <p className="font-medium text-blue-900">student@edulearn.com</p>
                    </div>
                  </div>
                  <div className="flex items-start space-x-3">
                    <Phone className="w-5 h-5 text-blue-600 mt-0.5" />
                    <div className="flex-1">
                      <p className="text-sm text-blue-600">Phone Number</p>
                      <p className="font-medium text-blue-900">+91 98765 43210</p>
                    </div>
                  </div>
                  <div className="flex items-start space-x-3">
                    <Calendar className="w-5 h-5 text-blue-600 mt-0.5" />
                    <div className="flex-1">
                      <p className="text-sm text-blue-600">Date of Birth</p>
                      <p className="font-medium text-blue-900">January 15, 2010</p>
                    </div>
                  </div>
                  <div className="flex items-start space-x-3">
                    <MapPin className="w-5 h-5 text-blue-600 mt-0.5" />
                    <div className="flex-1">
                      <p className="text-sm text-blue-600">Address</p>
                      <p className="font-medium text-blue-900">Village Rampur, District Sitapur, Uttar Pradesh</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Achievements */}
              <div className="bg-white rounded-xl shadow-sm border border-blue-100 p-6">
                <h3 className="text-lg font-bold text-blue-900 mb-4">Recent Achievements</h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  {[
                    { emoji: "🏆", title: "First Place", desc: "Math Quiz" },
                    { emoji: "⭐", title: "Perfect Score", desc: "English Test" },
                    { emoji: "📚", title: "Bookworm", desc: "10 Lessons Done" },
                    { emoji: "🎯", title: "Goal Crusher", desc: "Weekly Target" },
                    { emoji: "🔥", title: "5 Day Streak", desc: "Daily Login" },
                    { emoji: "💡", title: "Quick Learner", desc: "Fast Progress" },
                  ].map((achievement, index) => (
                    <div
                      key={index}
                      className="bg-gradient-to-br from-blue-50 to-cyan-50 rounded-lg p-4 text-center border border-blue-100 hover:shadow-md transition-shadow"
                    >
                      <div className="text-3xl mb-2">{achievement.emoji}</div>
                      <p className="font-medium text-blue-900 text-sm">{achievement.title}</p>
                      <p className="text-xs text-blue-600">{achievement.desc}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Right Column - Settings */}
            <div className="space-y-6">
              {/* Settings */}
              <div className="bg-white rounded-xl shadow-sm border border-blue-100 p-6">
                <h3 className="text-lg font-bold text-blue-900 mb-4">Settings</h3>
                <div className="space-y-3">
                  <button className="w-full flex items-center justify-between p-3 rounded-lg hover:bg-blue-50 transition-colors text-left">
                    <div className="flex items-center space-x-3">
                      <Bell className="w-5 h-5 text-blue-600" />
                      <span className="text-blue-900">Notifications</span>
                    </div>
                    <div className="w-12 h-6 bg-blue-600 rounded-full relative">
                      <div className="absolute right-1 top-1 w-4 h-4 bg-white rounded-full"></div>
                    </div>
                  </button>
                  <button className="w-full flex items-center justify-between p-3 rounded-lg hover:bg-blue-50 transition-colors text-left">
                    <div className="flex items-center space-x-3">
                      <Download className="w-5 h-5 text-blue-600" />
                      <span className="text-blue-900">Auto-Download</span>
                    </div>
                    <div className="w-12 h-6 bg-gray-300 rounded-full relative">
                      <div className="absolute left-1 top-1 w-4 h-4 bg-white rounded-full"></div>
                    </div>
                  </button>
                </div>
              </div>

              {/* Account Actions */}
              <div className="bg-white rounded-xl shadow-sm border border-blue-100 p-6">
                <h3 className="text-lg font-bold text-blue-900 mb-4">Account</h3>
                <div className="space-y-2">
                  <button className="w-full flex items-center space-x-3 p-3 rounded-lg hover:bg-blue-50 transition-colors text-left">
                    <Lock className="w-5 h-5 text-blue-600" />
                    <span className="text-blue-900">Change Password</span>
                  </button>
                  <button className="w-full flex items-center space-x-3 p-3 rounded-lg hover:bg-blue-50 transition-colors text-left">
                    <HelpCircle className="w-5 h-5 text-blue-600" />
                    <span className="text-blue-900">Help & Support</span>
                  </button>
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center space-x-3 p-3 rounded-lg hover:bg-red-50 transition-colors text-left text-red-600"
                  >
                    <LogOut className="w-5 h-5" />
                    <span>Logout</span>
                  </button>
                </div>
              </div>

              {/* App Info */}
              <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
                <p className="text-sm text-blue-700 text-center">
                  <strong>EduLearn v1.0</strong>
                  <br />
                  <span className="text-xs">Last updated: March 2026</span>
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
