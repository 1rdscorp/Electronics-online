-- Testbench: applies all four input combinations
library ieee;
use ieee.std_logic_1164.all;

entity gates_tb is
end entity gates_tb;   -- a testbench has no ports

architecture sim of gates_tb is
  signal a, b, y_and, y_or : std_logic;
begin
  -- the design under test (DUT)
  dut: entity work.gates
    port map (a => a, b => b, y_and => y_and, y_or => y_or);

  stimulus: process
  begin
    a <= '0'; b <= '0'; wait for 10 ns;
    a <= '0'; b <= '1'; wait for 10 ns;
    a <= '1'; b <= '0'; wait for 10 ns;
    a <= '1'; b <= '1'; wait for 10 ns;
    report "All four input combinations applied.";
    wait;   -- nothing more to do: wait for ever
  end process;
end architecture sim;
