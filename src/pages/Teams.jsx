import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Users, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import TeamCard from '../components/TeamCard';
import TeamForm from '../components/TeamForm';
import * as apiService from '../services/api';

const Teams = ({ teams, setTeams }) => {
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingTeamId, setEditingTeamId] = useState(null);
  
  // Get team data for editing
  const getTeamForEditing = (teamId) => {
    return teams.find(team => team.id === teamId) || null;
  };
  
  // Create a new team
  const handleCreateTeam = async (teamData) => {
    try {
      // Save to API
      const savedTeam = await apiService.addTeam(teamData);
      
      // Update state
      setTeams(prevTeams => [...prevTeams, savedTeam]);
      
      // Hide form
      setShowCreateForm(false);
    } catch (error) {
      console.error('Error creating team:', error);
      // Fallback to local state update if API fails
      setTeams(prevTeams => [...prevTeams, teamData]);
      setShowCreateForm(false);
    }
  };
  
  // Update an existing team
  const handleUpdateTeam = async (teamData) => {
    try {
      // Validate team data
      if (!teamData || !teamData.id) {
        throw new Error('Invalid team data');
      }

      // Save to API
      const updatedTeam = await apiService.updateTeam(teamData.id, teamData);
      
      // Update state
      setTeams(prevTeams => 
        prevTeams.map(team => team.id === teamData.id ? updatedTeam : team)
      );
      
      // Exit edit mode
      setEditingTeamId(null);
    } catch (error) {
      console.error('Error updating team:', error);
      // Show error to user
      alert('Failed to update team. Please try again.');
      // Revert state if needed
      setTeams(prevTeams => [...prevTeams]);
      setEditingTeamId(null);
    }
  };
  
  // Delete a team
  const handleDeleteTeam = async (teamId) => {
    try {
      // Validate team ID
      if (!teamId && teamId !== 0) {
        throw new Error('Invalid team ID');
      }

      // Delete from API
      await apiService.deleteTeam(teamId);
      
      // Update state
      setTeams(prevTeams => prevTeams.filter(team => team.id !== teamId));
    } catch (error) {
      console.error('Error deleting team:', error);
      // Show error to user
      alert('Failed to delete team. Please try again.');
      // Revert state if needed
      setTeams(prevTeams => [...prevTeams]);
    }
  };
  
  // Start editing a team
  const handleEditTeam = (teamId) => {
    setEditingTeamId(teamId);
  };
  
  // Cancel team creation or editing
  const handleCancelTeamForm = () => {
    setShowCreateForm(false);
    setEditingTeamId(null);
  };

  return (
    <div className="teams-page">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-pink-500">
          <Users className="inline mr-2" size={28} />
          My Teams
        </h1>
        {!showCreateForm && !editingTeamId && (
          <button
            onClick={() => setShowCreateForm(true)}
            className="btn-cute flex items-center"
          >
            <Plus size={18} className="mr-1" />
            Create Team
          </button>
        )}
        {(showCreateForm || editingTeamId) && (
          <button
            onClick={handleCancelTeamForm}
            className="btn-cute flex items-center bg-gray-500 hover:bg-gray-600"
          >
            <X size={18} className="mr-1" />
            Cancel
          </button>
        )}
      </div>
      
      {/* Create Team Form */}
      <AnimatePresence>
        {showCreateForm && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="mb-8 overflow-hidden"
          >
            <TeamForm
              mode="create"
              onSubmit={handleCreateTeam}
              onCancel={handleCancelTeamForm}
            />
          </motion.div>
        )}
      </AnimatePresence>
      
      {/* Edit Team Form */}
      <AnimatePresence>
        {editingTeamId && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="mb-8 overflow-hidden"
          >
            <TeamForm
              mode="edit"
              initialData={getTeamForEditing(editingTeamId)}
              onSubmit={handleUpdateTeam}
              onCancel={handleCancelTeamForm}
            />
          </motion.div>
        )}
      </AnimatePresence>
      
      {/* Team List */}
      {teams.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-xl shadow-md border-2 border-pink-200">
          <img 
            src="/empty-team.png" 
            alt="No teams"
            className="w-32 h-32 mx-auto mb-4 pixelated opacity-70"
            onError={e => e.target.src = "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/poke-ball.png"}
          />
          <h2 className="text-xl font-bold mb-2 text-gray-700">No Teams Yet</h2>
          <p className="text-gray-500 mb-6">Create your first team to start battling!</p>
          <button
            onClick={() => setShowCreateForm(true)}
            className="btn-cute"
          >
            <Plus size={18} className="mr-1" />
            Create Team
          </button>
        </div>
      ) : (
        <div className="teams-list grid grid-cols-1 md:grid-cols-2 gap-6">
          {teams.map(team => (
            <TeamCard 
              key={team.id} 
              team={team} 
              onEdit={handleEditTeam} 
              onDelete={handleDeleteTeam}
            />
          ))}
        </div>
      )}
      
      {/* Quick Links */}
      {teams.length > 0 && (
        <div className="mt-8 text-center">
          <h3 className="text-xl font-bold mb-4 text-purple-600">Ready to Battle?</h3>
          <div className="flex flex-wrap justify-center gap-4">
            <Link to="/battle" className="btn-cute">
              1v1 Battle
            </Link>
            <Link to="/team-battle" className="btn-cute bg-purple-500 hover:bg-purple-600">
              Team Battle
            </Link>
          </div>
        </div>
      )}
    </div>
  );
};

export default Teams;