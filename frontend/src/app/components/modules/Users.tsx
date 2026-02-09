import { useState } from 'react';
import { 
  Users as UsersIcon, 
  UserPlus, 
  Search, 
  Filter,
  MoreVertical,
  Edit,
  Trash2,
  Shield,
  Mail,
  Phone,
  CheckCircle2,
  XCircle,
  Download,
  X,
  Key,
  Eye,
  EyeOff,
  AlertTriangle,
  Copy,
  Check,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Avatar, AvatarFallback } from '@/app/components/ui/avatar';
import { Badge } from '@/app/components/ui/badge';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';
import { Label } from '@/app/components/ui/label';
import { Checkbox } from '@/app/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/app/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/app/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/app/components/ui/dropdown-menu';

interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: string;
  accessLevels: ('admin' | 'inventory' | 'claims' | 'dispatcher')[];
  status: 'active' | 'inactive' | 'suspended';
  joinDate: string;
  lastActive: string;
  mustChangePassword: boolean;
}

const mockUsers: User[] = [
  {
    id: 'USR-001',
    name: 'Sarah Moyo',
    email: 'sarah.moyo@mars.co.zw',
    phone: '+263 77 123 4567',
    role: 'System Administrator',
    accessLevels: ['admin'],
    status: 'active',
    joinDate: '2024-01-15',
    lastActive: '2 minutes ago',
    mustChangePassword: false,
  },
  {
    id: 'USR-002',
    name: 'John Ncube',
    email: 'john.ncube@mars.co.zw',
    phone: '+263 77 234 5678',
    role: 'Inventory Officer',
    accessLevels: ['inventory'],
    status: 'active',
    joinDate: '2024-03-20',
    lastActive: '15 minutes ago',
    mustChangePassword: false,
  },
  {
    id: 'USR-003',
    name: 'Grace Mutasa',
    email: 'grace.mutasa@mars.co.zw',
    phone: '+263 77 345 6789',
    role: 'Claims Officer',
    accessLevels: ['claims'],
    status: 'active',
    joinDate: '2024-02-10',
    lastActive: '1 hour ago',
    mustChangePassword: false,
  },
  {
    id: 'USR-004',
    name: 'Michael Banda',
    email: 'michael.banda@mars.co.zw',
    phone: '+263 77 456 7890',
    role: 'Emergency Dispatcher',
    accessLevels: ['dispatcher'],
    status: 'active',
    joinDate: '2024-04-05',
    lastActive: '5 minutes ago',
    mustChangePassword: false,
  },
  {
    id: 'USR-005',
    name: 'Peter Moyo',
    email: 'peter.moyo@mars.co.zw',
    phone: '+263 77 567 8901',
    role: 'Inventory Supervisor',
    accessLevels: ['inventory'],
    status: 'inactive',
    joinDate: '2023-11-08',
    lastActive: '3 days ago',
    mustChangePassword: false,
  },
];

export function Users() {
  const [users, setUsers] = useState<User[]>(mockUsers);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterRole, setFilterRole] = useState('all');
  const [showAddUserDialog, setShowAddUserDialog] = useState(false);
  const [showEditUserDialog, setShowEditUserDialog] = useState(false);
  const [showPermissionsDialog, setShowPermissionsDialog] = useState(false);
  const [showPasswordDialog, setShowPasswordDialog] = useState(false);
  const [resetPasswordUser, setResetPasswordUser] = useState<User | null>(null);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [passwordCopied, setPasswordCopied] = useState(false);
  const [generatedPassword, setGeneratedPassword] = useState('');
  const [tempPassword, setTempPassword] = useState('');

  // Form states
  const [newUserForm, setNewUserForm] = useState({
    name: '',
    email: '',
    phone: '',
    role: '',
    password: '',
    accessLevels: [] as User['accessLevels'][0][],
  });

  const handleAddUser = () => {
    const newUser: User = {
      id: `USR-${String(users.length + 1).padStart(3, '0')}`,
      name: newUserForm.name,
      email: newUserForm.email,
      phone: newUserForm.phone,
      role: newUserForm.role,
      accessLevels: newUserForm.accessLevels,
      status: 'active',
      joinDate: new Date().toISOString().split('T')[0],
      lastActive: 'Just now',
      mustChangePassword: true,
    };
    setUsers([...users, newUser]);
    setShowAddUserDialog(false);
    setNewUserForm({
      name: '',
      email: '',
      phone: '',
      role: '',
      password: '',
      accessLevels: [],
    });
  };

  const handleEditUser = () => {
    if (!editingUser) return;
    setUsers(users.map(u => 
      u.id === editingUser.id ? editingUser : u
    ));
    setEditingUser(null);
    setShowEditUserDialog(false);
  };

  const handleOpenEditDialog = (user: User) => {
    setEditingUser(user);
    setShowEditUserDialog(true);
  };

  const handleOpenPermissionsDialog = (user: User) => {
    setEditingUser(user);
    setShowPermissionsDialog(true);
  };

  const handleDeleteUser = (id: string) => {
    setUsers(users.filter(u => u.id !== id));
    setDeleteConfirm(null);
  };

  const handleToggleUserStatus = (id: string) => {
    setUsers(users.map(u => 
      u.id === id 
        ? { ...u, status: u.status === 'active' ? 'inactive' : 'active' as User['status'] }
        : u
    ));
  };

  const handleToggleAccessLevel = (level: User['accessLevels'][0]) => {
    if (!editingUser) return;
    
    const newAccessLevels = editingUser.accessLevels.includes(level)
      ? editingUser.accessLevels.filter(l => l !== level)
      : [...editingUser.accessLevels, level];
    
    setEditingUser({ ...editingUser, accessLevels: newAccessLevels });
  };

  const filteredUsers = users.filter(user => {
    const matchesSearch = searchQuery === '' || 
      user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      user.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      user.role.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesStatus = filterStatus === 'all' || user.status === filterStatus;
    const matchesRole = filterRole === 'all' || user.accessLevels.includes(filterRole as any);

    return matchesSearch && matchesStatus && matchesRole;
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-800';
      case 'inactive':
        return 'bg-gray-100 text-gray-800';
      case 'suspended':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getAccessLevelColor = (level: string) => {
    switch (level) {
      case 'admin':
        return 'bg-purple-100 text-purple-800';
      case 'inventory':
        return 'bg-blue-100 text-blue-800';
      case 'claims':
        return 'bg-green-100 text-green-800';
      case 'dispatcher':
        return 'bg-orange-100 text-orange-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const generateRandomPassword = () => {
    const length = 12;
    const charset = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*()_+[]{}|;:,.<>?";
    let password = "";
    for (let i = 0; i < length; i++) {
      const randomIndex = Math.floor(Math.random() * charset.length);
      password += charset[randomIndex];
    }
    setGeneratedPassword(password);
    setTempPassword(password);
  };

  const handleCopyPassword = () => {
    navigator.clipboard.writeText(generatedPassword);
    setPasswordCopied(true);
    setTimeout(() => setPasswordCopied(false), 2000);
  };

  const handleResetPassword = () => {
    if (!resetPasswordUser) return;
    setUsers(users.map(u => 
      u.id === resetPasswordUser.id ? { ...u, mustChangePassword: true } : u
    ));
    setResetPasswordUser(null);
    setShowPasswordDialog(false);
  };

  return (
    <div className="p-6 space-y-6 bg-gray-50 min-h-full">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">System Users</h1>
          <p className="text-gray-600 mt-1">Manage user accounts, roles, and access permissions</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline">
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
          <Button onClick={() => setShowAddUserDialog(true)} className="bg-red-600 hover:bg-red-700">
            <UserPlus className="h-4 w-4 mr-2" />
            Add User
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Total Users</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <UsersIcon className="h-5 w-5 text-blue-600" />
              <span className="text-2xl font-bold">{users.length}</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Active Users</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-green-600" />
              <span className="text-2xl font-bold text-green-600">
                {users.filter(u => u.status === 'active').length}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Administrators</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Shield className="h-5 w-5 text-purple-600" />
              <span className="text-2xl font-bold">
                {users.filter(u => u.accessLevels.includes('admin')).length}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Inactive</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <XCircle className="h-5 w-5 text-gray-600" />
              <span className="text-2xl font-bold text-gray-600">
                {users.filter(u => u.status === 'inactive').length}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content */}
      <Card>
        <CardHeader>
          <CardTitle>User Directory</CardTitle>
          <CardDescription>Complete list of system users with access control management</CardDescription>
        </CardHeader>
        <CardContent>
          {/* Filters */}
          <div className="flex flex-col md:flex-row gap-4 mb-6">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search by name, email, or role..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger className="w-full md:w-48">
                <Filter className="h-4 w-4 mr-2" />
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="inactive">Inactive</SelectItem>
                <SelectItem value="suspended">Suspended</SelectItem>
              </SelectContent>
            </Select>
            <Select value={filterRole} onValueChange={setFilterRole}>
              <SelectTrigger className="w-full md:w-48">
                <Filter className="h-4 w-4 mr-2" />
                <SelectValue placeholder="Access Level" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Roles</SelectItem>
                <SelectItem value="admin">Admin</SelectItem>
                <SelectItem value="inventory">Inventory</SelectItem>
                <SelectItem value="claims">Claims</SelectItem>
                <SelectItem value="dispatcher">Dispatcher</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Users Table */}
          <div className="border rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">
                      User
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">
                      Role
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">
                      Access Level
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">
                      Last Active
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredUsers.map((user) => (
                    <tr key={user.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <Avatar>
                            <AvatarFallback className="bg-red-600 text-white">
                              {user.name.split(' ').map(n => n[0]).join('')}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="font-medium text-sm text-gray-900">{user.name}</p>
                            <p className="text-xs text-gray-500">{user.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-sm text-gray-900">{user.role}</span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1">
                          {user.accessLevels.map((level) => (
                            <Badge key={level} className={getAccessLevelColor(level)}>
                              {level}
                            </Badge>
                          ))}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <Badge className={getStatusColor(user.status)}>
                          {user.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-sm text-gray-600">{user.lastActive}</span>
                      </td>
                      <td className="px-4 py-3">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="sm">
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Actions</DropdownMenuLabel>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem onClick={() => handleOpenEditDialog(user)}>
                              <Edit className="h-4 w-4 mr-2" />
                              Edit Details
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleToggleUserStatus(user.id)}>
                              {user.status === 'active' ? (
                                <><XCircle className="h-4 w-4 mr-2" />Deactivate</>
                              ) : (
                                <><CheckCircle2 className="h-4 w-4 mr-2" />Activate</>
                              )}
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleOpenPermissionsDialog(user)}>
                              <Shield className="h-4 w-4 mr-2" />
                              Permissions
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => {
                              setResetPasswordUser(user);
                              setShowPasswordDialog(true);
                              generateRandomPassword();
                            }}>
                              <Key className="h-4 w-4 mr-2" />
                              Reset Password
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem 
                              className="text-red-600"
                              onClick={() => setDeleteConfirm(user.id)}
                            >
                              <Trash2 className="h-4 w-4 mr-2" />
                              Delete User
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {filteredUsers.length === 0 && (
            <div className="text-center py-12">
              <UsersIcon className="h-12 w-12 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500">No users found matching your filters</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Add User Dialog */}
      <Dialog open={showAddUserDialog} onOpenChange={setShowAddUserDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add New User</DialogTitle>
            <DialogDescription>
              Create a new system user account with role and access permissions
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Full Name</Label>
              <Input
                placeholder="Enter full name"
                value={newUserForm.name}
                onChange={(e) => setNewUserForm({ ...newUserForm, name: e.target.value })}
              />
            </div>
            <div>
              <Label>Email Address</Label>
              <Input
                type="email"
                placeholder="user@mars.co.zw"
                value={newUserForm.email}
                onChange={(e) => setNewUserForm({ ...newUserForm, email: e.target.value })}
              />
            </div>
            <div>
              <Label>Phone Number</Label>
              <Input
                placeholder="+263 77 123 4567"
                value={newUserForm.phone}
                onChange={(e) => setNewUserForm({ ...newUserForm, phone: e.target.value })}
              />
            </div>
            <div>
              <Label>Role Title</Label>
              <Input
                placeholder="e.g., System Administrator"
                value={newUserForm.role}
                onChange={(e) => setNewUserForm({ ...newUserForm, role: e.target.value })}
              />
            </div>
            <div>
              <Label>Initial Password <span className="text-red-600">*</span></Label>
              <div className="relative">
                <Input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Set temporary password"
                  value={newUserForm.password}
                  onChange={(e) => setNewUserForm({ ...newUserForm, password: e.target.value })}
                  className="pr-20"
                />
                <div className="absolute right-1 top-1/2 transform -translate-y-1/2 flex gap-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-7 px-2"
                    onClick={() => {
                      const generated = Array.from({ length: 12 }, () => 
                        'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*'[
                          Math.floor(Math.random() * 70)
                        ]
                      ).join('');
                      setNewUserForm({ ...newUserForm, password: generated });
                    }}
                  >
                    <Key className="h-3 w-3" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-7 px-2"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                  </Button>
                </div>
              </div>
              <p className="text-xs text-gray-500 mt-1 flex items-center gap-1">
                <AlertTriangle className="h-3 w-3 text-yellow-600" />
                User will be required to change password on first login
              </p>
            </div>
            <div>
              <Label className="mb-3 block">Access Levels</Label>
              <div className="space-y-2">
                {(['admin', 'inventory', 'claims', 'dispatcher'] as const).map((level) => (
                  <div key={level} className="flex items-center space-x-2">
                    <Checkbox
                      id={`new-${level}`}
                      checked={newUserForm.accessLevels.includes(level)}
                      onCheckedChange={(checked) => {
                        if (checked) {
                          setNewUserForm({
                            ...newUserForm,
                            accessLevels: [...newUserForm.accessLevels, level]
                          });
                        } else {
                          setNewUserForm({
                            ...newUserForm,
                            accessLevels: newUserForm.accessLevels.filter(l => l !== level)
                          });
                        }
                      }}
                    />
                    <label
                      htmlFor={`new-${level}`}
                      className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 capitalize"
                    >
                      {level}
                    </label>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddUserDialog(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleAddUser}
              disabled={!newUserForm.name || !newUserForm.email || !newUserForm.password || newUserForm.accessLevels.length === 0}
              className="bg-red-600 hover:bg-red-700"
            >
              <UserPlus className="h-4 w-4 mr-2" />
              Add User
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit User Dialog */}
      <Dialog open={showEditUserDialog} onOpenChange={setShowEditUserDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Edit User Details</DialogTitle>
            <DialogDescription>
              Update user information and account details
            </DialogDescription>
          </DialogHeader>
          {editingUser && (
            <div className="space-y-4">
              <div>
                <Label>Full Name</Label>
                <Input
                  value={editingUser.name}
                  onChange={(e) => setEditingUser({ ...editingUser, name: e.target.value })}
                />
              </div>
              <div>
                <Label>Email Address</Label>
                <Input
                  type="email"
                  value={editingUser.email}
                  onChange={(e) => setEditingUser({ ...editingUser, email: e.target.value })}
                />
              </div>
              <div>
                <Label>Phone Number</Label>
                <Input
                  value={editingUser.phone}
                  onChange={(e) => setEditingUser({ ...editingUser, phone: e.target.value })}
                />
              </div>
              <div>
                <Label>Role Title</Label>
                <Input
                  value={editingUser.role}
                  onChange={(e) => setEditingUser({ ...editingUser, role: e.target.value })}
                />
              </div>
              <div>
                <Label>Status</Label>
                <Select 
                  value={editingUser.status} 
                  onValueChange={(value) => setEditingUser({ ...editingUser, status: value as User['status'] })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="inactive">Inactive</SelectItem>
                    <SelectItem value="suspended">Suspended</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => {
              setShowEditUserDialog(false);
              setEditingUser(null);
            }}>
              Cancel
            </Button>
            <Button onClick={handleEditUser} className="bg-red-600 hover:bg-red-700">
              <Edit className="h-4 w-4 mr-2" />
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Permissions Dialog */}
      <Dialog open={showPermissionsDialog} onOpenChange={setShowPermissionsDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Manage Access Permissions</DialogTitle>
            <DialogDescription>
              Configure system access levels for {editingUser?.name}
            </DialogDescription>
          </DialogHeader>
          {editingUser && (
            <div className="space-y-4">
              <div className="p-3 bg-gray-50 rounded-lg">
                <p className="text-sm text-gray-600 mb-1">User Account</p>
                <p className="font-semibold">{editingUser.name}</p>
                <p className="text-sm text-gray-500">{editingUser.email}</p>
              </div>
              
              <div>
                <Label className="mb-3 block">Access Levels</Label>
                <div className="space-y-3">
                  {(['admin', 'inventory', 'claims', 'dispatcher'] as const).map((level) => (
                    <div key={level} className="flex items-start space-x-3 p-3 border rounded-lg hover:bg-gray-50">
                      <Checkbox
                        id={`perm-${level}`}
                        checked={editingUser.accessLevels.includes(level)}
                        onCheckedChange={() => handleToggleAccessLevel(level)}
                      />
                      <div className="flex-1">
                        <label
                          htmlFor={`perm-${level}`}
                          className="text-sm font-medium capitalize cursor-pointer"
                        >
                          {level}
                        </label>
                        <p className="text-xs text-gray-500 mt-0.5">
                          {level === 'admin' && 'Full system access including user management'}
                          {level === 'inventory' && 'Manage inventory and supplies'}
                          {level === 'claims' && 'Process claims and documents'}
                          {level === 'dispatcher' && 'Real-time emergency coordination'}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {editingUser.accessLevels.length === 0 && (
                <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg text-sm text-yellow-800">
                  ⚠️ User must have at least one access level to use the system
                </div>
              )}
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => {
              setShowPermissionsDialog(false);
              setEditingUser(null);
            }}>
              Cancel
            </Button>
            <Button 
              onClick={handleEditUser}
              disabled={!editingUser || editingUser.accessLevels.length === 0}
              className="bg-red-600 hover:bg-red-700"
            >
              <Shield className="h-4 w-4 mr-2" />
              Save Permissions
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={!!deleteConfirm} onOpenChange={() => setDeleteConfirm(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-600">
              <Trash2 className="h-5 w-5" />
              Delete User
            </DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this user? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-sm text-red-800">
              <strong>Warning:</strong> Deleting this user will:
            </p>
            <ul className="list-disc list-inside text-sm text-red-800 mt-2 space-y-1">
              <li>Permanently remove their account</li>
              <li>Revoke all access permissions</li>
              <li>Maintain audit trail records</li>
            </ul>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteConfirm(null)}>
              Cancel
            </Button>
            <Button 
              onClick={() => deleteConfirm && handleDeleteUser(deleteConfirm)}
              className="bg-red-600 hover:bg-red-700"
            >
              <Trash2 className="h-4 w-4 mr-2" />
              Delete User
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reset Password Dialog */}
      <Dialog open={showPasswordDialog} onOpenChange={setShowPasswordDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Reset User Password</DialogTitle>
            <DialogDescription>
              Generate and reset a new password for {resetPasswordUser?.name}
            </DialogDescription>
          </DialogHeader>
          {resetPasswordUser && (
            <div className="space-y-4">
              <div className="p-3 bg-gray-50 rounded-lg">
                <p className="text-sm text-gray-600 mb-1">User Account</p>
                <p className="font-semibold">{resetPasswordUser.name}</p>
                <p className="text-sm text-gray-500">{resetPasswordUser.email}</p>
              </div>
              
              <div>
                <Label className="mb-3 block">New Password</Label>
                <div className="relative">
                  <Input
                    type={showPassword ? 'text' : 'password'}
                    value={tempPassword}
                    onChange={(e) => setTempPassword(e.target.value)}
                    className="pr-10"
                  />
                  <Button
                    variant="ghost"
                    size="sm"
                    className="absolute right-1 top-1/2 transform -translate-y-1/2"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </Button>
                </div>
                <div className="flex gap-2 mt-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={generateRandomPassword}
                  >
                    <Key className="h-3 w-3 mr-1" />
                    Generate
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleCopyPassword}
                    disabled={!tempPassword}
                  >
                    {passwordCopied ? (
                      <><Check className="h-3 w-3 mr-1" />Copied!</>
                    ) : (
                      <><Copy className="h-3 w-3 mr-1" />Copy</>
                    )}
                  </Button>
                </div>
              </div>

              <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="h-4 w-4 text-yellow-600 mt-0.5" />
                  <div className="text-xs text-yellow-800">
                    <p className="font-medium mb-1">Security Notice:</p>
                    <p>User will be required to change this password on their next login for security compliance.</p>
                  </div>
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => {
              setShowPasswordDialog(false);
              setResetPasswordUser(null);
            }}>
              Cancel
            </Button>
            <Button 
              onClick={handleResetPassword}
              disabled={!tempPassword}
              className="bg-red-600 hover:bg-red-700"
            >
              <Key className="h-4 w-4 mr-2" />
              Reset Password
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}